import type { BoardView } from '../../shared/protocol';
import type { Messages } from './i18n.svelte';

function columnsFor(board: BoardView, only: string | null) {
  return board.columns
    .filter((c) => !only || c.id === only)
    .map((c) => ({ col: c, notes: board.notes.filter((n) => n.columnId === c.id && !n.hidden) }));
}

export function toMarkdown(board: BoardView, t: Messages, only: string | null): string {
  const lines = [`# ${board.title}`, ''];
  for (const { col, notes } of columnsFor(board, only)) {
    lines.push(`## ${col.title}`, '');
    if (!notes.length) lines.push(`_${t.emptyColumn}_`);
    for (const n of [...notes].sort((a, b) => b.votes - a.votes)) {
      const extra = [
        n.votes ? t.exportVotes(n.votes) : '',
        n.owner ? t.ownerPrefix(n.owner) : '',
        n.author ? n.author : ''
      ].filter(Boolean);
      lines.push(`- ${n.text.replace(/\n+/g, ' ')}${extra.length ? ` (${extra.join(' · ')})` : ''}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

const csvCell = (v: string | number) => {
  let s = String(v);
  // Evita que una hoja de cálculo interprete la nota como fórmula.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(board: BoardView, t: Messages, only: string | null): string {
  const rows: (string | number)[][] = [t.csvHeader];
  for (const { col, notes } of columnsFor(board, only))
    for (const n of notes) rows.push([col.title, n.text, n.votes, n.author ?? '', n.owner]);
  return '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}

export function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slug(s: string) {
  return (
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase() || 'ronda'
  );
}
