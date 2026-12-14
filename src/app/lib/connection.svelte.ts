// Conexión en tiempo real con un tablero. Aplica los cambios al momento
// (optimista), los guarda en cola si no hay red y los reenvía al volver.
import {
  randomId,
  type BoardView,
  type ClientMessage,
  type ClientOp,
  type ErrorCode,
  type NoteView,
  type ServerMessage
} from '../../shared/protocol';

export type Status = 'connecting' | 'open' | 'reconnecting' | 'fatal';
const FATAL: ErrorCode[] = ['bad_key', 'not_found', 'link_changed', 'board_deleted'];

interface Queued {
  opId: string;
  op: ClientOp;
  sent: boolean;
  resent: boolean;
}

export class BoardConnection {
  board = $state.raw<BoardView | null>(null);
  status = $state<Status>('connecting');
  fatal = $state<ErrorCode | null>(null);
  queue = $state.raw<Queued[]>([]);
  /** Diferencia entre el reloj del servidor y el local, para el temporizador. */
  clockSkew = $state(0);

  view = $derived(this.board ? applyLocal(this.board, this.queue) : null);

  onError: (code: ErrorCode, op?: ClientOp) => void = () => {};
  onLink: (which: 'edit' | 'read', key: string) => void = () => {};
  onState: (prev: BoardView | null, next: BoardView) => void = () => {};

  private ws: WebSocket | null = null;
  private retry = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private ping: ReturnType<typeof setInterval> | null = null;
  private closed = false;

  constructor(
    private boardId: string,
    private key: string,
    private pid: string,
    private name: string | null
  ) {}

  start() {
    this.closed = false;
    this.connect();
    window.addEventListener('online', this.wake);
    document.addEventListener('visibilitychange', this.wake);
  }

  stop() {
    this.closed = true;
    window.removeEventListener('online', this.wake);
    document.removeEventListener('visibilitychange', this.wake);
    if (this.timer) clearTimeout(this.timer);
    if (this.ping) clearInterval(this.ping);
    this.ws?.close();
  }

  setName(name: string | null) {
    this.name = name;
    this.ws?.close(); // Reconecta con el nombre nuevo.
  }

  send(op: ClientOp): string {
    const q: Queued = { opId: randomId(9), op, sent: false, resent: false };
    this.queue = [...this.queue, q];
    this.flush();
    return q.opId;
  }

  rotateLink(which: 'edit' | 'read') {
    this.raw({ type: 'rotateLink', opId: randomId(9), which });
  }

  private wake = () => {
    if (document.visibilityState === 'hidden' || this.closed || this.status === 'fatal') return;
    if (!this.ws || this.ws.readyState > WebSocket.OPEN) {
      if (this.timer) clearTimeout(this.timer);
      this.retry = 0;
      this.connect();
    }
  };

  private connect() {
    if (this.closed) return;
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${location.host}/api/boards/${encodeURIComponent(this.boardId)}/ws`);
    this.ws = ws;
    ws.onopen = () => {
      // La clave viaja dentro del socket, no en la URL: así no queda en registros.
      this.raw({ type: 'hello', key: this.key, pid: this.pid, name: this.name });
    };
    ws.onmessage = (e) => this.receive(JSON.parse(e.data) as ServerMessage);
    ws.onclose = () => {
      if (this.ping) clearInterval(this.ping);
      if (this.ws !== ws || this.closed || this.status === 'fatal') return;
      this.status = this.board ? 'reconnecting' : 'connecting';
      this.queue = this.queue.map((q) => ({ ...q, sent: false }));
      const delay = Math.min(10_000, 500 * 2 ** this.retry++) * (0.8 + Math.random() * 0.4);
      this.timer = setTimeout(() => this.connect(), delay);
    };
  }

  private raw(m: ClientMessage) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m));
  }

  private flush() {
    if (this.status !== 'open') return;
    let changed = false;
    const next = this.queue.map((q) => {
      if (q.sent) return q;
      changed = true;
      this.raw({ type: 'op', opId: q.opId, op: q.op });
      return { ...q, sent: true };
    });
    if (changed) this.queue = next;
  }

  private receive(m: ServerMessage) {
    switch (m.type) {
      case 'state': {
        const prev = this.board;
        this.clockSkew = m.board.serverNow - Date.now();
        this.board = m.board;
        if (this.status !== 'open') {
          this.status = 'open';
          this.retry = 0;
          // Lo que no se confirmó antes del corte se reenvía; si ya se aplicó, el error se ignora.
          this.queue = this.queue.map((q) => ({ ...q, resent: q.resent || q.sent, sent: false }));
          this.flush();
          if (this.ping) clearInterval(this.ping);
          this.ping = setInterval(() => this.raw({ type: 'ping' }), 25_000);
        }
        this.onState(prev, m.board);
        break;
      }
      case 'ack':
        this.queue = this.queue.filter((q) => q.opId !== m.opId);
        break;
      case 'error': {
        const q = m.opId ? this.queue.find((x) => x.opId === m.opId) : undefined;
        if (q) this.queue = this.queue.filter((x) => x !== q);
        if (FATAL.includes(m.code)) {
          this.status = 'fatal';
          this.fatal = m.code;
          this.ws?.close();
          return;
        }
        if (q?.resent && m.code === 'invalid') return;
        this.onError(m.code, q?.op);
        break;
      }
      case 'link':
        this.onLink(m.which, m.key);
        break;
    }
  }
}

/** Aplica en local las operaciones aún sin confirmar, para que todo responda al instante. */
export function applyLocal(board: BoardView, queue: Queued[]): BoardView {
  if (!queue.length) return board;
  let notes: (NoteView & { pending?: boolean })[] = board.notes;
  let used = board.myVotesUsed;
  let { notesHidden, locked, title, votesPerPerson } = board;
  for (const { op } of queue) {
    switch (op.t) {
      case 'addNote':
        if (!notes.some((n) => n.id === op.id))
          notes = [
            ...notes,
            {
              id: op.id,
              columnId: op.columnId,
              hidden: false,
              text: op.text.trim(),
              author: null,
              owner: op.owner ?? '',
              votes: 0,
              myVote: false,
              mine: true,
              createdAt: Date.now(),
              pending: true
            }
          ];
        break;
      case 'editNote':
        notes = notes.map((n) =>
          n.id === op.id ? { ...n, text: op.text ?? n.text, owner: op.owner ?? n.owner } : n
        );
        break;
      case 'deleteNote':
        notes = notes.filter((n) => n.id !== op.id);
        break;
      case 'moveNote': {
        const n = notes.find((x) => x.id === op.id);
        if (!n) break;
        const rest = notes.filter((x) => x.id !== op.id);
        const inCol = rest.filter((x) => x.columnId === op.columnId);
        const moved = { ...n, columnId: op.columnId };
        if (op.index >= inCol.length) {
          const last = inCol[inCol.length - 1];
          const at = last ? rest.indexOf(last) + 1 : rest.length;
          notes = [...rest.slice(0, at), moved, ...rest.slice(at)];
        } else {
          const at = rest.indexOf(inCol[Math.max(0, op.index)]);
          notes = [...rest.slice(0, at), moved, ...rest.slice(at)];
        }
        break;
      }
      case 'vote':
        notes = notes.map((n) => {
          if (n.id !== op.id || n.myVote === op.on) return n;
          if (op.on && used >= votesPerPerson) return n;
          used += op.on ? 1 : -1;
          return { ...n, myVote: op.on, votes: n.votes + (op.on ? 1 : -1) };
        });
        break;
      case 'setHidden':
        notesHidden = op.hidden;
        break;
      case 'setLocked':
        locked = op.locked;
        break;
      case 'setTitle':
        title = op.title;
        break;
      case 'setVotes':
        votesPerPerson = op.perPerson;
        break;
    }
  }
  return { ...board, notes, myVotesUsed: used, notesHidden, locked, title, votesPerPerson };
}
