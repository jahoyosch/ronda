import { describe, expect, it } from 'vitest';
import { applyOp, createBoard, purge, viewFor, type Actor, type BoardState } from '../src/worker/board';

let n = 0;
const newId = () => `col${String(++n).padStart(6, '0')}`;
const fac: Actor = { pid: 'facilitator01', role: 'facilitator', name: 'Lucía' };
const ana: Actor = { pid: 'participant01', role: 'edit', name: 'Ana' };
const bea: Actor = { pid: 'participant02', role: 'edit', name: null };
const reader: Actor = { pid: 'reader000001', role: 'read', name: null };
const extra = { online: 3, participants: [], now: 0 };

function board(): BoardState {
  return createBoard({
    id: 'board0000001',
    title: 'Retro',
    template: 'retro',
    lang: 'es',
    now: 0,
    keyHashes: { edit: 'e', read: 'r', facilitator: 'f' },
    shareKeys: { edit: 'ek', read: 'rk' },
    newId
  });
}

describe('tablero', () => {
  it('crea las columnas de la plantilla en el idioma pedido', () => {
    const b = board();
    expect(b.columns.map((c) => c.title)).toEqual(['Qué fue bien', 'Qué mejorar', 'Ideas', 'Acciones']);
    expect(b.columns[3].actions).toBe(true);
  });

  it('acepta las columnas editadas al crear y descarta las inválidas', () => {
    const base = { id: 'board0000002', title: 'X', template: 'retro' as const, lang: 'es' as const, now: 0, keyHashes: { edit: 'e', read: 'r', facilitator: 'f' }, shareKeys: { edit: 'ek', read: 'rk' }, newId };
    const b = createBoard({ ...base, columns: [{ title: ' Bien ', color: 'mint' }, { title: 'Tareas', color: 'yellow', actions: true }] });
    expect(b.columns.map((c) => [c.title, c.actions])).toEqual([['Bien', false], ['Tareas', true]]);
    const bad = createBoard({ ...base, columns: [{ title: '', color: 'mint' }] });
    expect(bad.columns).toHaveLength(4);
  });

  it('solo el facilitador recibe los enlaces para compartir', () => {
    const b = board();
    expect(viewFor(b, fac, extra).shareKeys).toEqual({ edit: 'ek', read: 'rk' });
    expect(viewFor(b, ana, extra).shareKeys).toBeUndefined();
  });

  it('solo lectura no puede escribir', () => {
    const b = board();
    const r = applyOp(b, { t: 'addNote', id: 'note00000001', columnId: b.columns[0].id, text: 'hola' }, reader, 1);
    expect(r).toEqual({ ok: false, code: 'forbidden' });
  });

  it('las notas ocultas no envían texto ni autor a los demás', () => {
    const b = board();
    applyOp(b, { t: 'setHidden', hidden: true }, fac, 1);
    applyOp(b, { t: 'addNote', id: 'note00000001', columnId: b.columns[0].id, text: 'secreto' }, ana, 2);
    const paraBea = viewFor(b, bea, extra).notes[0];
    expect(paraBea).toMatchObject({ hidden: true, text: '', author: null });
    const paraFac = viewFor(b, fac, extra).notes[0];
    expect(paraFac.hidden).toBe(true);
    const paraAna = viewFor(b, ana, extra).notes[0];
    expect(paraAna).toMatchObject({ hidden: false, text: 'secreto', mine: true });
    applyOp(b, { t: 'setHidden', hidden: false }, fac, 3);
    expect(viewFor(b, bea, extra).notes[0].text).toBe('secreto');
  });

  it('limita los votos por persona en el servidor', () => {
    const b = board();
    applyOp(b, { t: 'setVotes', perPerson: 2 }, fac, 1);
    for (let i = 1; i <= 3; i++)
      applyOp(b, { t: 'addNote', id: `note0000000${i}`, columnId: b.columns[0].id, text: `n${i}` }, ana, 2);
    expect(applyOp(b, { t: 'vote', id: 'note00000001', on: true }, bea, 3).ok).toBe(true);
    expect(applyOp(b, { t: 'vote', id: 'note00000002', on: true }, bea, 3).ok).toBe(true);
    expect(applyOp(b, { t: 'vote', id: 'note00000003', on: true }, bea, 3)).toEqual({ ok: false, code: 'vote_limit' });
    applyOp(b, { t: 'vote', id: 'note00000001', on: false }, bea, 4);
    expect(applyOp(b, { t: 'vote', id: 'note00000003', on: true }, bea, 5).ok).toBe(true);
    expect(viewFor(b, bea, extra).myVotesUsed).toBe(2);
  });

  it('solo la autora o el facilitador borran una nota, y se puede deshacer', () => {
    const b = board();
    applyOp(b, { t: 'addNote', id: 'note00000001', columnId: b.columns[0].id, text: 'x' }, ana, 1);
    expect(applyOp(b, { t: 'deleteNote', id: 'note00000001' }, bea, 2).ok).toBe(false);
    expect(applyOp(b, { t: 'deleteNote', id: 'note00000001' }, ana, 2).ok).toBe(true);
    expect(viewFor(b, ana, extra).notes).toHaveLength(0);
    expect(applyOp(b, { t: 'restoreNote', id: 'note00000001' }, ana, 3).ok).toBe(true);
    expect(viewFor(b, ana, extra).notes).toHaveLength(1);
  });

  it('mueve notas entre columnas en la posición pedida', () => {
    const b = board();
    const [a, c] = b.columns;
    for (const id of ['note0000000a', 'note0000000b'])
      applyOp(b, { t: 'addNote', id, columnId: c.id, text: id }, ana, 1);
    applyOp(b, { t: 'addNote', id: 'note0000000c', columnId: a.id, text: 'c' }, ana, 1);
    applyOp(b, { t: 'moveNote', id: 'note0000000c', columnId: c.id, index: 1 }, bea, 2);
    const ids = viewFor(b, ana, extra).notes.filter((x) => x.columnId === c.id).map((x) => x.id);
    expect(ids).toEqual(['note0000000a', 'note0000000c', 'note0000000b']);
  });

  it('un tablero bloqueado solo lo cambia el facilitador', () => {
    const b = board();
    applyOp(b, { t: 'setLocked', locked: true }, fac, 1);
    const add = { t: 'addNote', id: 'note00000001', columnId: b.columns[0].id, text: 'x' } as const;
    expect(applyOp(b, add, ana, 2)).toEqual({ ok: false, code: 'locked' });
    expect(applyOp(b, add, fac, 2).ok).toBe(true);
  });

  it('borrar el tablero exige escribir su nombre', () => {
    const b = board();
    expect(applyOp(b, { t: 'deleteBoard', confirmTitle: 'otro' }, fac, 1).ok).toBe(false);
    expect(applyOp(b, { t: 'deleteBoard', confirmTitle: 'Retro' }, fac, 1).ok).toBe(true);
    expect(applyOp(b, { t: 'setHidden', hidden: true }, fac, 2)).toEqual({ ok: false, code: 'board_deleted' });
    expect(applyOp(b, { t: 'restoreBoard' }, fac, 3).ok).toBe(true);
  });

  it('vacía la papelera pasados 30 días', () => {
    const b = board();
    applyOp(b, { t: 'addNote', id: 'note00000001', columnId: b.columns[0].id, text: 'x' }, ana, 0);
    applyOp(b, { t: 'deleteNote', id: 'note00000001' }, ana, 0);
    purge(b, 31 * 24 * 3600 * 1000);
    expect(b.notes).toHaveLength(0);
  });

  it('las notas son texto plano sin caracteres de control', () => {
    const b = board();
    applyOp(b, { t: 'addNote', id: 'note00000001', columnId: b.columns[0].id, text: '  hola\u0000\nmundo ' }, ana, 0);
    expect(b.notes[0].text).toBe('hola\nmundo');
  });
});
