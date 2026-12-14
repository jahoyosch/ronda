// Lógica pura del tablero: sin E/S, para poder probarla aislada.
import {
  ID_RE,
  LIMITS,
  PAPER_COLORS,
  type BoardView,
  type ClientOp,
  type ColumnView,
  type ErrorCode,
  type NewColumn,
  type PaperColor,
  type Role,
  type TemplateId
} from '../shared/protocol';
import { TEMPLATES, type Lang } from '../shared/templates';

export const TRASH_DAYS = 30;
export const INACTIVE_DAYS = 180;
const DAY = 24 * 60 * 60 * 1000;

export interface Note {
  id: string;
  columnId: string;
  text: string;
  authorPid: string;
  authorName: string | null;
  owner: string;
  createdAt: number;
  deletedAt: number | null;
}

export interface BoardState {
  id: string;
  title: string;
  createdAt: number;
  lastActivity: number;
  version: number;
  columns: ColumnView[];
  /** En orden de presentación dentro de cada columna. */
  notes: Note[];
  /** noteId -> pids que han votado. */
  votes: Record<string, string[]>;
  notesHidden: boolean;
  locked: boolean;
  votesPerPerson: number;
  timerEndsAt: number | null;
  deletedAt: number | null;
  keyHashes: { edit: string; read: string; facilitator: string };
  /** Los enlaces de edición y lectura se comparten abiertamente; el facilitador los ve en cualquier dispositivo. */
  shareKeys: { edit: string; read: string };
}

export interface Actor {
  pid: string;
  role: Role;
  name: string | null;
}

export type Result = { ok: true } | { ok: false; code: ErrorCode };
const ok: Result = { ok: true };
const fail = (code: ErrorCode): Result => ({ ok: false, code });

export function createBoard(opts: {
  id: string;
  title: string;
  template: TemplateId;
  lang: Lang;
  columns?: NewColumn[];
  now: number;
  keyHashes: BoardState['keyHashes'];
  shareKeys: BoardState['shareKeys'];
  newId: () => string;
}): BoardState {
  const custom = validColumns(opts.columns);
  const cols = custom
    ? custom.map((c) => ({ title: c.title, color: c.color, actions: !!c.actions }))
    : (TEMPLATES[opts.template] ?? TEMPLATES.blank).map((c) => ({ title: c.title[opts.lang], color: c.color, actions: !!c.actions }));
  return {
    id: opts.id,
    title: clean(opts.title, LIMITS.boardTitle) || 'Ronda',
    createdAt: opts.now,
    lastActivity: opts.now,
    version: 1,
    columns: cols.map((c) => ({ id: opts.newId(), ...c })),
    notes: [],
    votes: {},
    notesHidden: false,
    locked: false,
    votesPerPerson: 3,
    timerEndsAt: null,
    deletedAt: null,
    keyHashes: opts.keyHashes,
    shareKeys: opts.shareKeys
  };
}

/** Columnas elegidas al crear: de 1 a 8, con nombre y un color de papel válido. */
export function validColumns(input: unknown): NewColumn[] | null {
  if (!Array.isArray(input) || input.length < 1 || input.length > LIMITS.maxColumns) return null;
  const out: NewColumn[] = [];
  for (const c of input) {
    const title = clean(c?.title, LIMITS.columnTitle);
    if (!title || !PAPER_COLORS.includes(c?.color)) return null;
    out.push({ title, color: c.color, actions: c.actions === true });
  }
  return out;
}

/** Quita caracteres de control y recorta. Las notas son solo texto plano. */
export function clean(s: unknown, max: number, multiline = false): string {
  if (typeof s !== 'string') return '';
  const re = multiline ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g;
  return s.replace(re, '').trim().slice(0, max);
}

const liveNotes = (s: BoardState) => s.notes.filter((n) => n.deletedAt === null);

export function votesUsedBy(s: BoardState, pid: string): number {
  let used = 0;
  for (const n of liveNotes(s)) if (s.votes[n.id]?.includes(pid)) used++;
  return used;
}

const isFacilitatorOp = (t: ClientOp['t']) =>
  [
    'setHidden',
    'setLocked',
    'setVotes',
    'resetVotes',
    'setTimer',
    'setTitle',
    'addColumn',
    'editColumn',
    'moveColumn',
    'deleteColumn',
    'deleteBoard',
    'restoreBoard'
  ].includes(t);

export function applyOp(s: BoardState, op: ClientOp, actor: Actor, now: number): Result {
  if (!op || typeof op !== 'object' || typeof op.t !== 'string') return fail('invalid');
  const fac = actor.role === 'facilitator';
  if (actor.role === 'read') return fail('forbidden');
  if (s.deletedAt !== null && op.t !== 'restoreBoard') return fail('board_deleted');
  if (isFacilitatorOp(op.t) && !fac) return fail('forbidden');
  if (s.locked && !fac) return fail('locked');

  const r = run(s, op, actor, now);
  if (r.ok) {
    s.version++;
    s.lastActivity = now;
  }
  return r;
}

function run(s: BoardState, op: ClientOp, actor: Actor, now: number): Result {
  const fac = actor.role === 'facilitator';
  const col = (id: unknown) => s.columns.find((c) => c.id === id);
  const note = (id: unknown) => s.notes.find((n) => n.id === id && n.deletedAt === null);
  const canEditNote = (n: Note) => fac || n.authorPid === actor.pid;

  switch (op.t) {
    case 'addNote': {
      const c = col(op.columnId);
      const text = clean(op.text, LIMITS.noteText, true);
      if (!c || !text || typeof op.id !== 'string' || !ID_RE.test(op.id)) return fail('invalid');
      if (s.notes.some((n) => n.id === op.id)) return fail('invalid');
      if (liveNotes(s).length >= LIMITS.maxNotes) return fail('too_many_notes');
      s.notes.push({
        id: op.id,
        columnId: c.id,
        text,
        authorPid: actor.pid,
        authorName: actor.name,
        owner: c.actions ? clean(op.owner, LIMITS.ownerText) : '',
        createdAt: now,
        deletedAt: null
      });
      return ok;
    }
    case 'editNote': {
      const n = note(op.id);
      if (!n) return fail('invalid');
      if (!canEditNote(n)) return fail('forbidden');
      if (op.text !== undefined) {
        const text = clean(op.text, LIMITS.noteText, true);
        if (!text) return fail('invalid');
        n.text = text;
      }
      if (op.owner !== undefined) n.owner = clean(op.owner, LIMITS.ownerText);
      return ok;
    }
    case 'moveNote': {
      const n = note(op.id);
      const c = col(op.columnId);
      if (!n || !c || typeof op.index !== 'number' || !Number.isFinite(op.index)) return fail('invalid');
      s.notes.splice(s.notes.indexOf(n), 1);
      n.columnId = c.id;
      // `index` cuenta solo las notas vivas de la columna de destino.
      const target = liveNotes(s).filter((x) => x.columnId === c.id);
      const idx = Math.max(0, Math.min(Math.floor(op.index), target.length));
      if (idx >= target.length) {
        const last = target[target.length - 1];
        s.notes.splice(last ? s.notes.indexOf(last) + 1 : s.notes.length, 0, n);
      } else {
        s.notes.splice(s.notes.indexOf(target[idx]), 0, n);
      }
      return ok;
    }
    case 'deleteNote': {
      const n = note(op.id);
      if (!n) return fail('invalid');
      if (!canEditNote(n)) return fail('forbidden');
      n.deletedAt = now;
      return ok;
    }
    case 'restoreNote': {
      const n = s.notes.find((x) => x.id === op.id && x.deletedAt !== null);
      if (!n) return fail('invalid');
      if (!canEditNote(n)) return fail('forbidden');
      if (now - (n.deletedAt ?? 0) > TRASH_DAYS * DAY) return fail('invalid');
      if (!col(n.columnId)) n.columnId = s.columns[0].id;
      if (liveNotes(s).length >= LIMITS.maxNotes) return fail('too_many_notes');
      n.deletedAt = null;
      return ok;
    }
    case 'vote': {
      const n = note(op.id);
      if (!n) return fail('invalid');
      if (s.votesPerPerson <= 0) return fail('forbidden');
      if (s.notesHidden && n.authorPid !== actor.pid) return fail('forbidden');
      const voters = (s.votes[n.id] ??= []);
      const has = voters.includes(actor.pid);
      if (op.on && !has) {
        if (votesUsedBy(s, actor.pid) >= s.votesPerPerson) return fail('vote_limit');
        voters.push(actor.pid);
      } else if (!op.on && has) {
        voters.splice(voters.indexOf(actor.pid), 1);
      }
      return ok;
    }
    case 'setHidden':
      s.notesHidden = !!op.hidden;
      return ok;
    case 'setLocked':
      s.locked = !!op.locked;
      return ok;
    case 'setVotes': {
      const v = Math.floor(Number(op.perPerson));
      if (!Number.isFinite(v) || v < 0 || v > LIMITS.maxVotesPerPerson) return fail('invalid');
      s.votesPerPerson = v;
      return ok;
    }
    case 'resetVotes':
      s.votes = {};
      return ok;
    case 'setTimer': {
      if (op.seconds === null) {
        s.timerEndsAt = null;
        return ok;
      }
      const sec = Math.floor(Number(op.seconds));
      if (!Number.isFinite(sec) || sec < 1 || sec > LIMITS.maxTimerSeconds) return fail('invalid');
      s.timerEndsAt = now + sec * 1000;
      return ok;
    }
    case 'setTitle': {
      const t = clean(op.title, LIMITS.boardTitle);
      if (!t) return fail('invalid');
      s.title = t;
      return ok;
    }
    case 'addColumn': {
      const t = clean(op.title, LIMITS.columnTitle);
      if (!t || !ID_RE.test(op.id) || col(op.id) || !PAPER_COLORS.includes(op.color)) return fail('invalid');
      if (s.columns.length >= LIMITS.maxColumns) return fail('invalid');
      s.columns.push({ id: op.id, title: t, color: op.color, actions: false });
      return ok;
    }
    case 'editColumn': {
      const c = col(op.id);
      if (!c) return fail('invalid');
      if (op.title !== undefined) {
        const t = clean(op.title, LIMITS.columnTitle);
        if (!t) return fail('invalid');
        c.title = t;
      }
      if (op.color !== undefined) {
        if (!PAPER_COLORS.includes(op.color as PaperColor)) return fail('invalid');
        c.color = op.color;
      }
      return ok;
    }
    case 'moveColumn': {
      const c = col(op.id);
      if (!c || typeof op.index !== 'number') return fail('invalid');
      s.columns.splice(s.columns.indexOf(c), 1);
      s.columns.splice(Math.max(0, Math.min(Math.floor(op.index), s.columns.length)), 0, c);
      return ok;
    }
    case 'deleteColumn': {
      const c = col(op.id);
      if (!c || s.columns.length <= 1) return fail('invalid');
      s.columns.splice(s.columns.indexOf(c), 1);
      // Sus notas van a la papelera; al restaurarlas caen en la primera columna.
      for (const n of s.notes) if (n.columnId === c.id && n.deletedAt === null) n.deletedAt = now;
      return ok;
    }
    case 'deleteBoard': {
      if (clean(op.confirmTitle, LIMITS.boardTitle) !== s.title) return fail('invalid');
      s.deletedAt = now;
      s.timerEndsAt = null;
      return ok;
    }
    case 'restoreBoard': {
      if (s.deletedAt === null) return fail('invalid');
      s.deletedAt = null;
      return ok;
    }
    default:
      return fail('invalid');
  }
}

/** Borra definitivamente lo que lleva más de 30 días en la papelera. */
export function purge(s: BoardState, now: number): void {
  const gone = new Set(
    s.notes.filter((n) => n.deletedAt !== null && now - n.deletedAt > TRASH_DAYS * DAY).map((n) => n.id)
  );
  if (!gone.size) return;
  s.notes = s.notes.filter((n) => !gone.has(n.id));
  for (const id of gone) delete s.votes[id];
}

/** Próxima vez que el tablero necesita mantenimiento. */
export function nextAlarm(s: BoardState): number {
  const times = [s.lastActivity + INACTIVE_DAYS * DAY];
  if (s.deletedAt !== null) times.push(s.deletedAt + TRASH_DAYS * DAY);
  for (const n of s.notes) if (n.deletedAt !== null) times.push(n.deletedAt + TRASH_DAYS * DAY + 1000);
  return Math.min(...times);
}

export function shouldDestroy(s: BoardState, now: number): boolean {
  if (s.deletedAt !== null && now - s.deletedAt > TRASH_DAYS * DAY) return true;
  return now - s.lastActivity > INACTIVE_DAYS * DAY;
}

/**
 * Lo que ve cada persona. Mientras las notas están ocultas, el servidor
 * no envía el texto ni el autor de las notas ajenas: no es un desenfoque.
 */
export function viewFor(
  s: BoardState,
  actor: Actor,
  extra: { online: number; participants: string[]; now: number }
): BoardView {
  const fac = actor.role === 'facilitator';
  const notes = liveNotes(s).map((n) => {
    const mine = n.authorPid === actor.pid;
    const hidden = s.notesHidden && !mine;
    const voters = s.votes[n.id] ?? [];
    return {
      id: n.id,
      columnId: n.columnId,
      hidden,
      text: hidden ? '' : n.text,
      author: hidden ? null : n.authorName,
      owner: hidden ? '' : n.owner,
      votes: hidden ? 0 : voters.length,
      myVote: voters.includes(actor.pid),
      mine,
      createdAt: n.createdAt
    };
  });
  return {
    id: s.id,
    title: s.title,
    version: s.version,
    role: actor.role,
    columns: s.columns.map((c) => ({ ...c })),
    notes,
    notesHidden: s.notesHidden,
    locked: s.locked,
    votesPerPerson: s.votesPerPerson,
    myVotesUsed: votesUsedBy(s, actor.pid),
    timerEndsAt: s.timerEndsAt,
    serverNow: extra.now,
    online: extra.online,
    participants: extra.participants,
    deletedAt: s.deletedAt,
    shareKeys: fac ? { ...s.shareKeys } : undefined,
    trash: fac
      ? s.notes
          .filter((n) => n.deletedAt !== null)
          .map((n) => ({ id: n.id, columnId: n.columnId, text: n.text, deletedAt: n.deletedAt! }))
      : actor.role === 'edit'
        ? s.notes
            .filter((n) => n.deletedAt !== null && n.authorPid === actor.pid)
            .map((n) => ({ id: n.id, columnId: n.columnId, text: n.text, deletedAt: n.deletedAt! }))
        : undefined
  };
}
