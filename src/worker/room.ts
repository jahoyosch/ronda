// Un Durable Object por tablero: guarda el estado y reparte los cambios por WebSocket.
import { DurableObject } from 'cloudflare:workers';
import {
  ID_RE,
  LIMITS,
  randomId,
  type ClientMessage,
  type Role,
  type ServerMessage,
  type NewColumn,
  type TemplateId
} from '../shared/protocol';
import { pickLang } from '../shared/templates';
import {
  applyOp,
  createBoard,
  clean,
  nextAlarm,
  purge,
  shouldDestroy,
  viewFor,
  type Actor,
  type BoardState
} from './board';
import type { Stats, StatDelta } from './stats';

export interface Env {
  BOARDS: DurableObjectNamespace<BoardRoom>;
  STATS: DurableObjectNamespace<Stats>;
  ASSETS: Fetcher;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET?: string;
}

interface Session {
  pid: string | null;
  role: Role | null;
  name: string | null;
  tokens: number;
  refill: number;
}

// Límite de frecuencia por conexión: ráfagas de 30, 10 operaciones por segundo sostenidas.
const BUCKET = 30;
const RATE_PER_MS = 10 / 1000;
// El contador global se actualiza en lotes, como mucho cada 15 s por tablero.
const STATS_EVERY_MS = 15_000;
// Personas distintas que se recuerdan por tablero para el contador (identificadores aleatorios, no datos personales).
const MAX_SEEN = 500;

export function statsStub(env: Env) {
  return env.STATS.get(env.STATS.idFromName('global'));
}

export async function sha256(s: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export class BoardRoom extends DurableObject<Env> {
  private board: BoardState | null = null;
  private pending: StatDelta = {};
  private lastFlush = 0;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.board = (await ctx.storage.get<BoardState>('board')) ?? null;
    });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}'));
  }

  async init(input: {
    id: string;
    title: string;
    template: TemplateId;
    lang: string;
    columns?: NewColumn[];
  }): Promise<{ editKey: string; readKey: string; facilitatorKey: string }> {
    if (this.board) throw new Error('exists');
    const editKey = randomId();
    const readKey = randomId();
    const facilitatorKey = randomId();
    this.board = createBoard({
      id: input.id,
      title: input.title,
      template: input.template,
      lang: pickLang(input.lang),
      columns: input.columns,
      now: Date.now(),
      keyHashes: {
        edit: await sha256(editKey),
        read: await sha256(readKey),
        facilitator: await sha256(facilitatorKey)
      },
      shareKeys: { edit: editKey, read: readKey },
      newId: () => randomId(9)
    });
    await this.save();
    return { editKey, readKey, facilitatorKey };
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected websocket', { status: 426 });
    if (!this.board) return new Response('Not found', { status: 404 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    const s: Session = { pid: null, role: null, name: null, tokens: BUCKET, refill: Date.now() };
    server.serializeAttachment(s);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    const size = typeof raw === 'string' ? raw.length : raw.byteLength;
    if (size > LIMITS.maxMessageBytes || typeof raw !== 'string') return this.send(ws, { type: 'error', code: 'invalid' });
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw);
    } catch {
      return this.send(ws, { type: 'error', code: 'invalid' });
    }
    const s = ws.deserializeAttachment() as Session;

    // Límite de frecuencia.
    const now = Date.now();
    s.tokens = Math.min(BUCKET, s.tokens + (now - s.refill) * RATE_PER_MS);
    s.refill = now;
    if (s.tokens < 1) {
      ws.serializeAttachment(s);
      return this.send(ws, { type: 'error', code: 'rate_limited', opId: (msg as { opId?: string }).opId });
    }
    s.tokens -= 1;
    ws.serializeAttachment(s);

    const board = this.board;
    if (!board) {
      this.send(ws, { type: 'error', code: 'not_found' });
      return ws.close(4004, 'not_found');
    }

    if (msg.type === 'hello') {
      const role = await this.roleFor(String(msg.key ?? ''));
      if (!role) {
        this.send(ws, { type: 'error', code: 'bad_key' });
        return ws.close(4003, 'bad_key');
      }
      if (board.deletedAt !== null && role !== 'facilitator') {
        this.send(ws, { type: 'error', code: 'board_deleted' });
        return ws.close(4010, 'board_deleted');
      }
      if (typeof msg.pid !== 'string' || !ID_RE.test(msg.pid)) return this.send(ws, { type: 'error', code: 'invalid' });
      s.pid = msg.pid;
      s.role = role;
      s.name = clean(msg.name, LIMITS.participantName) || null;
      ws.serializeAttachment(s);
      await this.countPerson(msg.pid);
      return this.broadcast();
    }

    if (!s.pid || !s.role) return this.send(ws, { type: 'error', code: 'forbidden' });
    const actor: Actor = { pid: s.pid, role: s.role, name: s.name };

    if (msg.type === 'op') {
      const r = applyOp(board, msg.op, actor, now);
      if (!r.ok) return this.send(ws, { type: 'error', opId: msg.opId, code: r.code });
      if (msg.op.t === 'addNote') this.count('notes');
      else if (msg.op.t === 'vote' && msg.op.on) this.count('votes');
      await this.save();
      // Primero el estado nuevo y luego la confirmación: así el cliente nunca vuelve a ver el estado anterior.
      this.broadcast();
      this.send(ws, { type: 'ack', opId: msg.opId });
      if (board.deletedAt !== null) this.closeAll((x) => x.role !== 'facilitator', 4010, 'board_deleted');
      return;
    }

    if (msg.type === 'rotateLink') {
      if (actor.role !== 'facilitator' || (msg.which !== 'edit' && msg.which !== 'read'))
        return this.send(ws, { type: 'error', opId: msg.opId, code: 'forbidden' });
      const key = randomId();
      board.keyHashes[msg.which] = await sha256(key);
      board.shareKeys[msg.which] = key;
      board.version++;
      await this.save();
      this.send(ws, { type: 'link', opId: msg.opId, which: msg.which, key });
      // Quien entró con el enlace antiguo pierde el acceso al momento.
      this.closeAll((x) => x.role === msg.which, 4001, 'link_changed');
      this.broadcast();
      return;
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    try {
      ws.close();
    } catch {
      /* ya cerrado */
    }
    this.broadcast(ws);
    // Al salir la última persona se envía lo que quede pendiente.
    if (this.sessions(ws).length === 0) this.flushStats(true);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    this.broadcast(ws);
  }

  private count(k: keyof StatDelta, n = 1): void {
    this.pending[k] = (this.pending[k] ?? 0) + n;
    this.flushStats(false);
  }

  private async countPerson(pid: string): Promise<void> {
    const seen = (await this.ctx.storage.get<string[]>('seen')) ?? [];
    if (seen.includes(pid) || seen.length >= MAX_SEEN) return;
    seen.push(pid);
    await this.ctx.storage.put('seen', seen);
    this.count('people');
  }

  /** Envía las sumas pendientes al contador global sin hacer esperar a nadie. */
  private flushStats(force: boolean): void {
    const now = Date.now();
    if (!force && now - this.lastFlush < STATS_EVERY_MS) return;
    const delta = this.pending;
    if (!Object.values(delta).some((n) => n)) return;
    this.pending = {};
    this.lastFlush = now;
    this.ctx.waitUntil(statsStub(this.env).add(delta).catch(() => undefined));
  }

  async alarm(): Promise<void> {
    const board = this.board;
    if (!board) return;
    const now = Date.now();
    if (shouldDestroy(board, now)) {
      this.closeAll(() => true, 4004, 'not_found');
      this.board = null;
      await this.ctx.storage.deleteAll();
      return;
    }
    purge(board, now);
    this.flushStats(true);
    await this.save();
  }

  private async roleFor(key: string): Promise<Role | null> {
    const b = this.board;
    if (!b || !key || key.length > 64) return null;
    const h = await sha256(key);
    if (h === b.keyHashes.facilitator) return 'facilitator';
    if (h === b.keyHashes.edit) return 'edit';
    if (h === b.keyHashes.read) return 'read';
    return null;
  }

  private async save(): Promise<void> {
    if (!this.board) return;
    await this.ctx.storage.put('board', this.board);
    await this.ctx.storage.setAlarm(nextAlarm(this.board));
  }

  private send(ws: WebSocket, m: ServerMessage): void {
    try {
      ws.send(JSON.stringify(m));
    } catch {
      /* conexión cerrada */
    }
  }

  private sessions(except?: WebSocket): { ws: WebSocket; s: Session }[] {
    return this.ctx
      .getWebSockets()
      .filter((ws) => ws !== except && ws.readyState === WebSocket.OPEN)
      .map((ws) => ({ ws, s: ws.deserializeAttachment() as Session }))
      .filter((x) => x.s?.pid && x.s.role);
  }

  /** Cada persona recibe su propia vista (las notas ocultas no viajan). */
  private broadcast(except?: WebSocket): void {
    const board = this.board;
    if (!board) return;
    const live = this.sessions(except);
    const byPid = new Map<string, string | null>();
    for (const { s } of live) if (!byPid.has(s.pid!)) byPid.set(s.pid!, s.name);
    const participants = [...byPid.values()].filter((n): n is string => !!n).sort();
    const now = Date.now();
    for (const { ws, s } of live) {
      const board_ = viewFor(board, { pid: s.pid!, role: s.role!, name: s.name }, { online: byPid.size, participants, now });
      this.send(ws, { type: 'state', board: board_ });
    }
  }

  private closeAll(pred: (s: Session) => boolean, code: number, reason: string): void {
    for (const { ws, s } of this.sessions()) {
      if (!pred(s)) continue;
      this.send(ws, { type: 'error', code: reason as 'link_changed' });
      try {
        ws.close(code, reason);
      } catch {
        /* ya cerrado */
      }
    }
  }
}
