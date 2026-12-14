// Todo lo que Ronda recuerda vive en este navegador: no hay cuentas.
import { randomId, type Role } from '../../shared/protocol';

export interface SavedBoard {
  id: string;
  title: string;
  /** La clave con más permisos que conocemos para este tablero. */
  key: string;
  role: Role;
  editKey?: string;
  readKey?: string;
  facilitatorKey?: string;
  lastOpened: number;
  /** Número de notas la última vez que se abrió. */
  notes?: number;
}

export interface Identity {
  pid: string;
  /** null = anónimo. */
  name: string | null;
  joined: boolean;
}

const read = <T>(k: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* almacenamiento lleno o bloqueado: seguimos sin recordar */
  }
};

export function savedBoards(): SavedBoard[] {
  return read<SavedBoard[]>('ronda:boards', []).sort((a, b) => b.lastOpened - a.lastOpened);
}

export function getSaved(id: string): SavedBoard | undefined {
  return savedBoards().find((b) => b.id === id);
}

export function saveBoard(b: Partial<SavedBoard> & { id: string }) {
  const all = savedBoards();
  const i = all.findIndex((x) => x.id === b.id);
  const merged = { ...(i >= 0 ? all[i] : { title: '', key: '', role: 'read', lastOpened: 0 }), ...b } as SavedBoard;
  if (i >= 0) all[i] = merged;
  else all.push(merged);
  write('ronda:boards', all.slice(0, 100));
}

export function forgetBoard(id: string) {
  write('ronda:boards', savedBoards().filter((b) => b.id !== id));
  localStorage.removeItem(`ronda:id:${id}`);
}

export function identity(boardId: string): Identity {
  const id = read<Identity | null>(`ronda:id:${boardId}`, null);
  if (id) return id;
  const fresh: Identity = { pid: randomId(), name: null, joined: false };
  write(`ronda:id:${boardId}`, fresh);
  return fresh;
}

export function saveIdentity(boardId: string, id: Identity) {
  write(`ronda:id:${boardId}`, id);
}

export function lastName(): string | null {
  return read<string | null>('ronda:lastName', null);
}
export function saveLastName(n: string | null) {
  write('ronda:lastName', n);
}

export interface Prefs {
  shortcuts: boolean;
}
export function prefs(): Prefs {
  return { shortcuts: true, ...read<Partial<Prefs>>('ronda:prefs', {}) };
}
export function savePrefs(p: Prefs) {
  write('ronda:prefs', p);
}

/** Vista elegida (Todas o una columna) por tablero. */
export function savedView(boardId: string): string {
  return read<string>(`ronda:view:${boardId}`, 'all');
}
export function saveView(boardId: string, v: string) {
  write(`ronda:view:${boardId}`, v);
}
