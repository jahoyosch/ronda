// Tipos y límites compartidos entre el navegador y el servidor.

export const LIMITS = {
  noteText: 1000,
  boardTitle: 120,
  columnTitle: 60,
  participantName: 40,
  ownerText: 60,
  maxNotes: 500,
  maxColumns: 8,
  maxVotesPerPerson: 20,
  maxMessageBytes: 4096,
  maxTimerSeconds: 60 * 60 * 2
} as const;

/** Seis pigmentos de papel, uno por columna. */
export const PAPER_COLORS = ['yellow', 'pink', 'sky', 'mint', 'peach', 'lavender'] as const;
export type PaperColor = (typeof PAPER_COLORS)[number];

export type Role = 'read' | 'edit' | 'facilitator';

export interface ColumnView {
  id: string;
  title: string;
  color: PaperColor;
  /** Columna de acciones: sus notas llevan responsable. */
  actions: boolean;
}

export interface NoteView {
  id: string;
  columnId: string;
  /** Oculta para quien la recibe: no lleva texto ni autor. */
  hidden: boolean;
  text: string;
  author: string | null;
  owner: string;
  votes: number;
  myVote: boolean;
  mine: boolean;
  createdAt: number;
  /** Solo en el cliente: aún no confirmada por el servidor. */
  pending?: boolean;
}

export interface TrashedNoteView {
  id: string;
  columnId: string;
  text: string;
  deletedAt: number;
}

export interface BoardView {
  id: string;
  title: string;
  version: number;
  role: Role;
  columns: ColumnView[];
  /** Ordenadas por columna y posición. */
  notes: NoteView[];
  notesHidden: boolean;
  locked: boolean;
  votesPerPerson: number;
  myVotesUsed: number;
  timerEndsAt: number | null;
  serverNow: number;
  online: number;
  participants: string[];
  deletedAt: number | null;
  /** Notas borradas: todas para el facilitador, las propias para quien edita. */
  trash?: TrashedNoteView[];
  /** Solo para el facilitador. */
  shareKeys?: { edit: string; read: string };
}

/** Lo que el cliente pide al servidor. */
export type ClientOp =
  | { t: 'addNote'; id: string; columnId: string; text: string; owner?: string }
  | { t: 'editNote'; id: string; text?: string; owner?: string }
  | { t: 'moveNote'; id: string; columnId: string; index: number }
  | { t: 'deleteNote'; id: string }
  | { t: 'restoreNote'; id: string }
  | { t: 'vote'; id: string; on: boolean }
  | { t: 'setHidden'; hidden: boolean }
  | { t: 'setLocked'; locked: boolean }
  | { t: 'setVotes'; perPerson: number }
  | { t: 'resetVotes' }
  | { t: 'setTimer'; seconds: number | null }
  | { t: 'setTitle'; title: string }
  | { t: 'addColumn'; id: string; title: string; color: PaperColor }
  | { t: 'editColumn'; id: string; title?: string; color?: PaperColor }
  | { t: 'moveColumn'; id: string; index: number }
  | { t: 'deleteColumn'; id: string }
  | { t: 'deleteBoard'; confirmTitle: string }
  | { t: 'restoreBoard' };

export type ClientMessage =
  | { type: 'hello'; key: string; pid: string; name: string | null }
  | { type: 'op'; opId: string; op: ClientOp }
  | { type: 'rotateLink'; opId: string; which: 'edit' | 'read' }
  | { type: 'ping' };

export type ErrorCode =
  | 'bad_key'
  | 'not_found'
  | 'forbidden'
  | 'locked'
  | 'rate_limited'
  | 'invalid'
  | 'vote_limit'
  | 'too_many_notes'
  | 'link_changed'
  | 'board_deleted';

export type ServerMessage =
  | { type: 'state'; board: BoardView }
  | { type: 'ack'; opId: string }
  | { type: 'error'; opId?: string; code: ErrorCode }
  | { type: 'link'; opId: string; which: 'edit' | 'read'; key: string }
  | { type: 'pong' };

export interface NewColumn {
  title: string;
  color: PaperColor;
  actions?: boolean;
}

export interface CreateBoardRequest {
  title: string;
  template: TemplateId;
  lang: string;
  /** Columnas tal como quedaron en el formulario; si faltan, se usan las de la plantilla. */
  columns?: NewColumn[];
  turnstileToken?: string;
}

export interface CreateBoardResponse {
  id: string;
  editKey: string;
  readKey: string;
  facilitatorKey: string;
}

export type TemplateId = 'retro' | 'starfish' | 'ssc' | 'proscons' | 'fourL' | 'blank';
export const TEMPLATE_IDS: TemplateId[] = ['retro', 'starfish', 'ssc', 'proscons', 'fourL', 'blank'];

/** Clave del navegador: 128 bits en base64url (22 caracteres). */
export function randomId(bytes = 16): string {
  const b = new Uint8Array(bytes);
  crypto.getRandomValues(b);
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export const ID_RE = /^[A-Za-z0-9_-]{8,32}$/;
