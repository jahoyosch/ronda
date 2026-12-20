<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import { LIMITS, randomId, type BoardView, type ClientOp, type ColumnView, type ErrorCode, type NoteView } from '../../shared/protocol';
  import { BoardConnection } from '../lib/connection.svelte';
  import { i18n } from '../lib/i18n.svelte';
  import { router } from '../lib/router.svelte';
  import { toasts } from '../lib/toasts.svelte';
  import { download, slug, toCsv, toExcel, toMarkdown, XLSX_TYPE } from '../lib/export';
  import type { DropTarget } from '../lib/drag';
  import * as store from '../lib/store';
  import Note from './Note.svelte';
  import Sheet from './Sheet.svelte';
  import JoinSheet from './JoinSheet.svelte';
  import ShareSheet from './ShareSheet.svelte';
  import ExportSheet from './ExportSheet.svelte';
  import BoardPanel from './BoardPanel.svelte';
  import Timer from './Timer.svelte';
  import Toasts from './Toasts.svelte';
  import Icon from './Icon.svelte';
  import Logo from './Logo.svelte';
  import { qrSvg } from '../lib/qr';

  const props: { id: string } = $props();
  // El componente se vuelve a crear al cambiar de tablero ({#key} en App), así que el id es fijo.
  const id = untrack(() => props.id);
  const t = $derived(i18n.t);

  // --- Acceso: la clave viaja en el fragmento (#k=…), que nunca llega al servidor en la URL.
  const params = new URLSearchParams(location.search);
  const fragKey = new URLSearchParams(location.hash.slice(1)).get('k');
  const saved = store.getSaved(id);
  const key = saved?.facilitatorKey ?? fragKey ?? saved?.key ?? null;
  const ident = store.identity(id);
  let myName = $state<string | null>(ident.name);
  let joined = $state(ident.joined);
  let prefs = $state(store.prefs());

  const conn = key ? new BoardConnection(id, key, ident.pid, ident.name) : null;
  const board = $derived(conn?.view ?? null);
  const role = $derived(board?.role ?? 'read');
  const fac = $derived(role === 'facilitator');
  const canWrite = $derived(!!board && role !== 'read' && (!board.locked || fac) && board.deletedAt === null);

  // --- Vista personal: Todas o una columna. Se recuerda por tablero y se puede compartir con ?col=.
  let view = $state<string>(params.get('col') ?? store.savedView(id));
  let query = $state('');
  let sortByVotes = $state(false);
  const selected = $derived(board?.columns.find((c) => c.id === view) ?? null);
  const visibleColumns = $derived(board ? (selected ? [selected] : board.columns) : []);

  function setView(v: string) {
    view = v;
    store.saveView(id, v);
    const u = new URL(location.href);
    if (v === 'all') u.searchParams.delete('col');
    else u.searchParams.set('col', v);
    history.replaceState(null, '', u);
  }

  const q = $derived(query.trim().toLowerCase());
  function notesOf(colId: string, b: BoardView): NoteView[] {
    let list = b.notes.filter((n) => n.columnId === colId);
    // Las notas ocultas cuentan, pero no se buscan hasta revelarlas.
    if (q) list = list.filter((n) => !n.hidden && (n.text.toLowerCase().includes(q) || n.owner.toLowerCase().includes(q)));
    if (sortByVotes) list = [...list].sort((a, b) => b.votes - a.votes);
    return list;
  }
  const totalOf = (colId: string) => board?.notes.filter((n) => n.columnId === colId).length ?? 0;
  const countLabel = (colId: string) => {
    if (!board) return '';
    const total = totalOf(colId);
    return q ? t.ofTotal(notesOf(colId, board).length, total) : String(total);
  };

  const hiddenCount = $derived(board?.notes.filter((n) => n.hidden).length ?? 0);
  const votesLeft = $derived(board ? Math.max(0, board.votesPerPerson - board.myVotesUsed) : 0);
  const statusText = $derived.by(() => {
    if (!board) return '';
    const parts: string[] = [];
    if (q) parts.push(t.matches(visibleColumns.reduce((n, c) => n + notesOf(c.id, board).length, 0)));
    else if (selected) parts.push(t.showingOnly(selected.title, notesOf(selected.id, board).length));
    if (board.notesHidden && hiddenCount > 0) parts.push(fac ? t.hiddenCountFacilitator(hiddenCount) : t.hiddenCount(hiddenCount));
    return parts.join(' ');
  });

  // --- Pantalla: el móvil ve una columna o la lista agrupada, con el compositor fijo abajo.
  let mobile = $state(window.matchMedia('(max-width: 639px)').matches);
  onMount(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const on = () => (mobile = mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  });
  $effect(() => {
    document.body.classList.toggle('board-sticky', mobile);
    return () => document.body.classList.remove('board-sticky');
  });

  // --- Hojas
  let joinOpen = $state(false);
  let shareOpen = $state(false);
  let panelOpen = $state(false);
  let exportOpen = $state(false);
  let menuNote = $state<NoteView | null>(null);
  let menuOpen = $state(false);
  let editingId = $state<string | null>(null);

  // --- Animaciones y avisos
  let flipping = $state(new Set<string>());
  let fresh = $state(new Set<string>());
  let announce = $state('');
  let pendingAnnounce = new Map<string, number>();
  let announceTimer: ReturnType<typeof setTimeout> | null = null;

  function say(text: string) {
    announce = '';
    setTimeout(() => (announce = text), 50);
  }

  const ERRORS: Partial<Record<ErrorCode, () => string>> = {
    rate_limited: () => t.errorRateLimited,
    locked: () => t.errorLocked,
    forbidden: () => t.errorForbidden,
    too_many_notes: () => t.errorTooManyNotes,
    invalid: () => t.errorInvalid
  };

  if (conn) {
    conn.onError = (code) => {
      if (code === 'vote_limit') toasts.show(t.votesExhausted(conn.board?.votesPerPerson ?? 0));
      else toasts.show((ERRORS[code] ?? ERRORS.invalid!)(), { tone: 'error' });
    };
    conn.onLink = () => toasts.show(t.linkChanged);
    conn.onState = (prev, next) => {
      remember(next);
      if (!prev) {
        if (!joined && next.role !== 'read' && next.deletedAt === null) joinOpen = true;
        if (params.get('invite') === '1' && next.role === 'facilitator') {
          shareOpen = true;
          const u = new URL(location.href);
          u.searchParams.delete('invite');
          history.replaceState(null, '', u);
        }
        return;
      }
      // Revelar: todas las notas que estaban ocultas se dan la vuelta a la vez.
      if (prev.notesHidden && !next.notesHidden) {
        const was = new Set(prev.notes.filter((n) => n.hidden).map((n) => n.id));
        flipping = was;
        setTimeout(() => (flipping = new Set()), 300 + 30 * next.columns.length + 100);
        say(t.notesRevealed);
      } else if (!prev.notesHidden && next.notesHidden) {
        say(t.notesHiddenToast);
      }
      // Notas nuevas de otras personas: se anuncian en lotes para no saturar.
      const known = new Set(prev.notes.map((n) => n.id));
      const arrived = next.notes.filter((n) => !known.has(n.id) && !n.mine);
      if (arrived.length) {
        fresh = new Set(arrived.map((n) => n.id));
        setTimeout(() => (fresh = new Set()), 400);
        for (const n of arrived) pendingAnnounce.set(n.columnId, (pendingAnnounce.get(n.columnId) ?? 0) + 1);
        if (announceTimer) clearTimeout(announceTimer);
        announceTimer = setTimeout(() => {
          const parts = [...pendingAnnounce].map(([c, k]) =>
            t.newNotes(k, next.columns.find((x) => x.id === c)?.title ?? '')
          );
          pendingAnnounce = new Map();
          say(parts.join('. '));
        }, 1500);
      }
    };
  }

  // Guarda el tablero en "Mis tableros" y deja en la barra de direcciones un enlace que se puede compartir.
  function remember(b: BoardView) {
    const patch: Partial<store.SavedBoard> & { id: string } = {
      id,
      title: b.title,
      key: key!,
      role: b.role,
      lastOpened: Date.now(),
      notes: b.notes.length
    };
    if (b.role === 'facilitator') {
      patch.facilitatorKey = key!;
      if (b.shareKeys) {
        patch.editKey = b.shareKeys.edit;
        patch.readKey = b.shareKeys.read;
      }
    }
    store.saveBoard(patch);
    const shareKey = b.role === 'facilitator' ? b.shareKeys?.edit : key;
    if (shareKey && location.hash !== `#k=${shareKey}`) history.replaceState(null, '', `${location.pathname}${location.search}#k=${shareKey}`);
    document.title = `${b.title} · Ronda`;
  }

  onMount(() => {
    conn?.start();
    return () => {
      conn?.stop();
      document.title = 'Ronda';
    };
  });

  function send(op: ClientOp) {
    conn?.send(op);
  }

  function join(name: string | null) {
    myName = name;
    joined = true;
    joinOpen = false;
    store.saveIdentity(id, { pid: ident.pid, name, joined: true });
    store.saveLastName(name);
    conn?.setName(name);
  }

  // --- Notas
  function addNote(columnId: string, text: string, owner = '') {
    const clean = text.trim();
    if (!clean) return false;
    send({ t: 'addNote', id: randomId(12), columnId, text: clean.slice(0, LIMITS.noteText), owner: owner.trim() || undefined });
    return true;
  }

  function vote(n: NoteView) {
    if (!board) return;
    if (!n.myVote && votesLeft <= 0) {
      toasts.show(t.votesExhausted(board.votesPerPerson));
      return;
    }
    send({ t: 'vote', id: n.id, on: !n.myVote });
  }

  function remove(n: NoteView) {
    send({ t: 'deleteNote', id: n.id });
    toasts.show(t.noteDeleted, { action: { label: t.undo, run: () => send({ t: 'restoreNote', id: n.id }) } });
  }

  async function moveTo(n: NoteView, columnId: string, index?: number, focus = false) {
    if (!board) return;
    const target = board.notes.filter((x) => x.columnId === columnId && x.id !== n.id);
    send({ t: 'moveNote', id: n.id, columnId, index: index ?? target.length });
    const title = board.columns.find((c) => c.id === columnId)?.title ?? '';
    say(t.moved(title));
    if (focus) {
      await tick();
      document.querySelector<HTMLElement>(`[data-note-id="${n.id}"]`)?.focus();
    }
  }

  function onDrop(n: NoteView, d: DropTarget) {
    if (!board) return;
    const sameCol = d.columnId === n.columnId;
    const current = board.notes.filter((x) => x.columnId === n.columnId).findIndex((x) => x.id === n.id);
    if (sameCol && d.index === current) return;
    moveTo(n, d.columnId, d.index);
  }

  function keyMove(n: NoteView, dir: 'left' | 'right' | 'up' | 'down') {
    if (!board) return;
    const cols = board.columns;
    const ci = cols.findIndex((c) => c.id === n.columnId);
    if (dir === 'left' || dir === 'right') {
      const next = cols[ci + (dir === 'left' ? -1 : 1)];
      if (next) moveTo(n, next.id, undefined, true);
    } else {
      const inCol = board.notes.filter((x) => x.columnId === n.columnId);
      const i = inCol.findIndex((x) => x.id === n.id);
      const to = dir === 'up' ? i - 1 : i + 1;
      if (to >= 0 && to < inCol.length) moveTo(n, n.columnId, to, true);
    }
  }

  function createAction(n: NoteView) {
    const actions = board?.columns.find((c) => c.actions);
    if (!actions) return;
    addNote(actions.id, n.text);
    toasts.show(t.actionCreated(actions.title));
  }

  function openMenu(n: NoteView) {
    menuNote = n;
    menuOpen = true;
  }

  // Flechas para moverse entre notas; Alt + flechas para moverlas.
  function navigate(e: KeyboardEvent) {
    const el = e.target as HTMLElement;
    if (!el.dataset?.noteId || e.altKey || e.ctrlKey || e.metaKey || !e.key.startsWith('Arrow')) return;
    // Las notas forman un mosaico en dos dimensiones: se va a la nota más cercana en la dirección de la flecha.
    const dir = e.key.slice(5);
    const a = el.getBoundingClientRect();
    const ax = a.left + a.width / 2;
    const ay = a.top + a.height / 2;
    let next: HTMLElement | undefined;
    let best = Infinity;
    for (const n of document.querySelectorAll<HTMLElement>('[data-note-id]')) {
      if (n === el || n.classList.contains('drag-ghost')) continue;
      const r = n.getBoundingClientRect();
      const dx = r.left + r.width / 2 - ax;
      const dy = r.top + r.height / 2 - ay;
      const main = dir === 'Left' ? -dx : dir === 'Right' ? dx : dir === 'Up' ? -dy : dy;
      if (main <= 4) continue;
      const cross = dir === 'Left' || dir === 'Right' ? Math.abs(dy) : Math.abs(dx);
      const score = main + cross * 3;
      if (score < best) {
        best = score;
        next = n;
      }
    }
    if (next) {
      e.preventDefault();
      next.tabIndex = 0;
      next.focus();
    }
  }

  // --- Compositor
  let composing = $state<string | null>(null);
  let draft = $state('');
  let ownerDraft = $state('');

  async function startComposing(colId: string) {
    composing = colId;
    draft = '';
    ownerDraft = '';
    await tick();
    const el = document.getElementById(`compose-${colId}`);
    el?.scrollIntoView({ block: 'nearest' });
    el?.focus();
  }

  function submitComposer(e?: Event) {
    e?.preventDefault();
    const col = composing;
    if (!col) return;
    if (addNote(col, draft, ownerDraft)) {
      draft = '';
      ownerDraft = '';
      // La nota se queda en su sitio y aparece otra en blanco, lista para la siguiente idea.
      tick().then(() => {
        const el = document.getElementById(`compose-${col}`);
        el?.scrollIntoView({ block: 'nearest' });
        el?.focus();
      });
    }
  }

  function composerKey(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      submitComposer();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (composing) closeComposer(composing);
    }
  }

  function closeComposer(col: string, refocus = true) {
    composing = null;
    draft = '';
    ownerDraft = '';
    if (refocus) tick().then(() => document.getElementById(`add-${col}`)?.focus());
  }

  /** Al salir de una nota nueva sin texto, desaparece (como un post-it que no llegó a escribirse). */
  function draftBlur(e: FocusEvent, col: string) {
    const to = e.relatedTarget as Node | null;
    if (to && (e.currentTarget as HTMLElement).contains(to)) return;
    if (!draft.trim() && composing === col) closeComposer(col, false);
  }

  /** El "+" de cada sección pone una nota nueva en blanco dentro de la sección, en su sitio. */
  function addFromHead(colId: string) {
    if (composing === colId) document.getElementById(`compose-${colId}`)?.focus();
    else startComposing(colId);
  }

  // --- Atajos de teclado (se pueden desactivar, WCAG 2.1.4)
  function shortcuts(e: KeyboardEvent) {
    if (presenting && e.key === 'Escape' && !(e.target as HTMLElement).closest('dialog')) {
      stopPresenting();
      return;
    }
    if (!prefs.shortcuts || !board || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target as HTMLElement;
    if (el.closest('input, textarea, select, [contenteditable], dialog')) return;
    if (/^[0-9]$/.test(e.key)) {
      const n = Number(e.key);
      if (n === 0) setView('all');
      else if (board.columns[n - 1]) setView(board.columns[n - 1].id);
      else return;
      e.preventDefault();
    } else if ((e.key === 'n' || e.key === 'N') && canWrite) {
      e.preventDefault();
      startComposing(selected?.id ?? board.columns[0].id);
    } else if ((e.key === 'v' || e.key === 'V') && el.dataset?.noteId) {
      const n = board.notes.find((x) => x.id === el.dataset.noteId);
      if (n && !n.hidden && canWrite && board.votesPerPerson > 0) {
        e.preventDefault();
        vote(n);
      }
    }
  }

  // --- Modo presentación: pantalla completa, letra grande y QR para entrar.
  let presenting = $state(false);
  let qrSmall = $state(false);
  const presentUrl = $derived.by(() => {
    if (!board) return '';
    const k = board.role === 'facilitator' ? board.shareKeys?.edit : key;
    return k ? `${location.origin}/b/${id}#k=${k}` : '';
  });
  async function startPresenting() {
    presenting = true;
    qrSmall = mobile;
    panelOpen = false;
    try {
      await document.documentElement.requestFullscreen?.();
    } catch {
      /* sin pantalla completa: el modo sigue funcionando */
    }
    await tick();
    document.getElementById('exit-present')?.focus();
  }
  function stopPresenting() {
    presenting = false;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }
  onMount(() => {
    const on = () => {
      if (!document.fullscreenElement && presenting) presenting = false;
    };
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  });
  $effect(() => {
    document.body.classList.toggle('presenting', presenting);
    return () => document.body.classList.remove('presenting');
  });

  // --- Exportar
  function exportBoard(kind: 'md' | 'csv' | 'xlsx' | 'print', only: string | null) {
    if (!board) return;
    const name = slug(board.title);
    if (kind === 'md') download(`${name}.md`, toMarkdown(board, t, only), 'text/markdown;charset=utf-8');
    else if (kind === 'csv') download(`${name}.csv`, toCsv(board, t, only), 'text/csv;charset=utf-8');
    else if (kind === 'xlsx') download(`${name}.xlsx`, toExcel(board, t, only), XLSX_TYPE);
    else {
      panelOpen = false;
      if (only) setView(only);
      setTimeout(() => window.print(), 300);
    }
  }

  const fatalText = $derived.by(() => {
    if (!key) return t.errorMissingKey;
    switch (conn?.fatal) {
      case 'bad_key':
        return t.errorBadKey;
      case 'link_changed':
        return t.errorLinkChanged;
      case 'board_deleted':
        return t.errorBoardDeleted;
      case 'not_found':
        return t.errorNotFound;
      default:
        return null;
    }
  });

  let online = $state(navigator.onLine);
  onMount(() => {
    const on = () => (online = navigator.onLine);
    window.addEventListener('online', on);
    window.addEventListener('offline', on);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', on);
    };
  });

  const initials = (name: string) =>
    name
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  const AVATAR = ['mint', 'sky', 'pink', 'lavender', 'peach', 'yellow'];
  const colIndex = (c: ColumnView) => board?.columns.findIndex((x) => x.id === c.id) ?? 0;
</script>

<svelte:window onkeydown={shortcuts} />

<a class="skip-link" href="#board-main">{t.skipToBoard}</a>

{#if fatalText}
  <main class="center">
    <Logo size={40} />
    <p role="alert">{fatalText}</p>
    <a class="btn btn-primary" href="/" onclick={(e) => { e.preventDefault(); router.go('/'); }}>{t.goHome}</a>
  </main>
{:else if !board}
  <main class="center" aria-busy="true">
    <Logo size={40} />
    <p>{t.boardLoading}</p>
  </main>
{:else}
  <header class="bar no-print">
    <a class="brand" href="/" aria-label="Ronda" onclick={(e) => { e.preventDefault(); router.go('/'); }}>
      <Logo />
    </a>
    <h1 class="title">{board.title}</h1>
    <div class="spacer"></div>
    {#if presenting}
      <button
        type="button"
        class="btn exit-present"
        class:btn-icon={mobile}
        id="exit-present"
        aria-label={mobile ? t.exitPresent : undefined}
        onclick={stopPresenting}
      >
        <Icon name="close" />{#if !mobile}{t.exitPresent}{/if}
      </button>
    {/if}
    {#if board.timerEndsAt}
      <span class="timer-slot"><Timer endsAt={board.timerEndsAt} skew={conn!.clockSkew} compact onAnnounce={say} /></span>
    {/if}
    {#if conn?.status === 'open' && online}
    <div class="presence desktop-only">
      <div class="avatars" aria-hidden="true">
        {#each board.participants.slice(0, 3) as p, i}
          <span style:background={`var(--paper-${AVATAR[i % AVATAR.length]})`}>{initials(p)}</span>
        {/each}
      </div>
      <span class="soft">{t.online(board.online)}</span>
    </div>
    {/if}
    {#if board.votesPerPerson > 0 && role !== 'read'}
      <span class="soft desktop-only">{t.votesLeft(votesLeft)}</span>
      <span class="votes-pill mobile-only tabular" title={t.votesLeft(votesLeft)}>
        <Icon name="vote" size={14} /><span aria-hidden="true">{votesLeft}</span><span class="visually-hidden">{t.votesLeft(votesLeft)}</span>
      </span>
    {/if}
    {#if fac && board.deletedAt === null}
      <button
        type="button"
        class="btn desktop-only"
        class:btn-primary={board.notesHidden}
        onclick={() => send({ t: 'setHidden', hidden: !board!.notesHidden })}
      >
        {board.notesHidden ? t.revealNotes : t.hideNotes}
      </button>
    {/if}
    <button type="button" class="btn desktop-only" onclick={() => (exportOpen = true)}><Icon name="download" />{t.export}</button>
    <button type="button" class="btn desktop-only" onclick={() => (shareOpen = true)}><Icon name="share" />{t.share}</button>
    {#if mobile}
      <button type="button" class="btn btn-icon" aria-label={t.export} onclick={() => (exportOpen = true)}><Icon name="download" /></button>
      <button type="button" class="btn btn-icon" aria-label={t.share} onclick={() => (shareOpen = true)}><Icon name="share" /></button>
    {/if}
    <button
      type="button"
      class="btn"
      class:btn-icon={!fac || mobile}
      aria-label={fac && !mobile ? undefined : t.boardMenu}
      onclick={() => (panelOpen = true)}
    >
      <Icon name={fac ? 'sliders' : 'more'} />
      {#if fac && !mobile}{t.facilitatorMenu}{/if}
    </button>
  </header>

  {#if board.deletedAt !== null}
    <main class="center" id="board-main">
      <p>{t.boardDeletedFacilitator}</p>
      <button type="button" class="btn btn-primary" onclick={() => send({ t: 'restoreBoard' })}>{t.restoreBoard}</button>
    </main>
  {:else}
    <div class="tools no-print">
      <div class="chips" role="group" aria-label={t.viewGroup}>
        <span class="soft desktop-only" aria-hidden="true">{t.viewLabel}</span>
        <button type="button" class="chip" aria-pressed={!selected} onclick={() => setView('all')}>
          {t.all} <span class="count tabular">{q ? '' : board.notes.length}</span>
        </button>
        {#each board.columns as c (c.id)}
          <button
            type="button"
            class="chip"
            aria-pressed={selected?.id === c.id}
            data-drop-column={c.id}
            data-drop-end="true"
            onclick={() => setView(c.id)}
          >
            <span class="dot" style:background={`var(--paper-${c.color})`} aria-hidden="true"></span>
            {c.title}
            <span class="count tabular">{countLabel(c.id)}</span>
          </button>
        {/each}
      </div>
      <div class="filters">
        <label class="search">
          <span class="visually-hidden">{t.filterLabel}</span>
          <Icon name="search" />
          <input type="search" class="input" bind:value={query} placeholder={t.filterPlaceholder} />
          {#if query}
            <button type="button" class="clear" aria-label={t.clearFilter} title={t.clearFilter} onclick={() => (query = '')}>
              <Icon name="close" size={16} />
            </button>
          {/if}
        </label>
        <label class="check">
          <input type="checkbox" bind:checked={sortByVotes} />
          <span>{t.sortByVotes}</span>
        </label>
      </div>
    </div>

    {#if role === 'read' || board.locked || (conn?.status !== 'open') || !online}
      <div class="notices no-print">
        {#if role === 'read'}
          <p class="notice">{t.readOnlyNotice}</p>
        {:else if board.locked}
          <p class="notice"><Icon name="lock" />{fac ? t.lockedNoticeFacilitator : t.lockedNotice}</p>
        {/if}
        {#if !online || conn?.status === 'reconnecting'}
          <p class="notice warn" role="status">
            <Icon name="offline" />{!online ? t.offline(conn?.queue.length ?? 0) : t.reconnecting}
          </p>
        {/if}
      </div>
    {/if}
    <div class="status-row no-print">
      <p class="status" role="status">{statusText}</p>
      {#if q}<button type="button" class="btn btn-ghost small" onclick={() => (query = '')}>{t.clearFilter}</button>{/if}
    </div>
    <h1 class="print-title">{board.title}</h1>

    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <main
      id="board-main"
      class="board"
      class:single={!!selected}
      class:mobile
      style:--cols={Math.min(visibleColumns.length, 6)}
      data-board-scroll
      tabindex="-1"
      onkeydown={navigate}
    >
      {#each visibleColumns as col (col.id)}
        {@const notes = notesOf(col.id, board)}
        <section class="column" data-column style:--sec={`var(--paper-${col.color})`} aria-label={t.columnLabel(col.title, totalOf(col.id))}>
          <div class="col-head">
            <span class="dot" style:background={`var(--paper-${col.color})`} aria-hidden="true"></span>
            <h2>{col.title}</h2>
            <span class="count tabular" aria-hidden="true">{countLabel(col.id)}</span>
            {#if canWrite}
              <button
                type="button"
                class="add no-print"
                id={`add-${col.id}`}
                title={t.addNoteTo(col.title)}
                aria-expanded={composing === col.id}
                onclick={() => addFromHead(col.id)}
              >
                <Icon name="plus" size={18} /><span class="visually-hidden">{t.addNoteTo(col.title)}</span>
              </button>
            {/if}
          </div>
          <div class="notes" data-drop-column={col.id} data-scroll-y>
            {#each notes as n (n.id)}
              <Note
                note={n}
                column={col}
                {canWrite}
                canManage={canWrite && (fac || n.mine)}
                votesOn={board.votesPerPerson > 0 && !n.hidden}
                flip={flipping.has(n.id)}
                flipDelay={30 * colIndex(col)}
                fresh={fresh.has(n.id)}
                ownHidden={board.notesHidden && n.mine}
                editing={editingId === n.id}
                onEditChange={(on) => (editingId = on ? n.id : null)}
                onVote={() => vote(n)}
                onMenu={() => openMenu(n)}
                onSave={(text, owner) => {
                  send({ t: 'editNote', id: n.id, text, owner: col.actions ? owner : undefined });
                }}
                onDrop={(d) => onDrop(n, d)}
                onKeyMove={(dir) => keyMove(n, dir)}
              />
            {/each}
            {#if canWrite && composing === col.id}
              <form
                class="draft"
                style:--paper={`var(--paper-${col.color})`}
                onsubmit={submitComposer}
                onfocusout={(e) => draftBlur(e, col.id)}
              >
                <label class="visually-hidden" for={`compose-${col.id}`}>{t.addNoteTo(col.title)}</label>
                <textarea
                  id={`compose-${col.id}`}
                  class="note-text"
                  rows="3"
                  maxlength={LIMITS.noteText}
                  placeholder={t.yourIdea}
                  bind:value={draft}
                  onkeydown={composerKey}
                ></textarea>
                {#if col.actions}
                  <label class="draft-owner">
                    <span class="visually-hidden">{t.ownerLabel}</span>
                    <input maxlength={LIMITS.ownerText} placeholder={t.ownerLabel} bind:value={ownerDraft} onkeydown={composerKey} />
                  </label>
                {/if}
                <div class="draft-actions">
                  <button type="button" class="draft-cancel" aria-label={t.cancel} title={t.cancel} onclick={() => closeComposer(col.id)}>
                    <Icon name="close" size={16} />
                  </button>
                  <button type="submit" class="draft-add" disabled={!draft.trim()}>{t.add}</button>
                </div>
              </form>
            {/if}
            {#if notes.length === 0 && composing !== col.id}
              {#if q}
                <p class="no-match">{t.noMatchesShort}</p>
              {:else if canWrite}
                <!-- Post-it fantasma: invita a escribir justo donde aparecerá la nota. -->
                <button
                  type="button"
                  class="ghost-note no-print"
                  style:--paper={`var(--paper-${col.color})`}
                  onclick={() => addFromHead(col.id)}
                >
                  <Icon name="plus" size={16} />{t.writeIdea}
                </button>
              {:else}
                <p class="no-match">{t.emptyColumn}</p>
              {/if}
            {/if}
          </div>
        </section>
      {/each}
    </main>

    {#if presenting && presentUrl}
      <aside class="present-qr no-print" class:small={qrSmall} aria-label={t.scanToJoin}>
        <div class="qr" role="img" aria-label={t.qrAlt}>{@html qrSvg(presentUrl)}</div>
        {#if !qrSmall}<p>{t.scanToJoin}</p>{/if}
        <button type="button" class="qr-toggle" aria-expanded={!qrSmall} onclick={() => (qrSmall = !qrSmall)}>
          {qrSmall ? t.showQr : t.hideQr}
        </button>
      </aside>
    {/if}

  {/if}

  <div class="visually-hidden" aria-live="polite">{announce}</div>

  <JoinSheet bind:open={joinOpen} onJoin={join} />
  <ShareSheet
    bind:open={shareOpen}
    boardId={id}
    {role}
    myKey={key!}
    editKey={board.shareKeys?.edit}
    readKey={board.shareKeys?.read}
    facilitatorKey={fac ? key! : undefined}
    onRotate={(w) => conn?.rotateLink(w)}
    returnFocus={() =>
      (board && document.getElementById(`add-${board.columns[0]?.id}`)) || document.getElementById('board-main')}
    boardTitle={board.title}
    onPresent={() => {
      shareOpen = false;
      startPresenting();
    }}
  />
  <ExportSheet
    bind:open={exportOpen}
    selectedColumn={selected?.id ?? null}
    columnTitle={selected?.title ?? ''}
    onExport={exportBoard}
  />
  <BoardPanel
    bind:open={panelOpen}
    {board}
    {myName}
    shortcuts={prefs.shortcuts}
    {send}
    onShare={() => {
      panelOpen = false;
      setTimeout(() => (shareOpen = true), 0);
    }}
    onPresent={startPresenting}
    onRename={(name) => {
      myName = name;
      store.saveIdentity(id, { pid: ident.pid, name, joined: true });
      store.saveLastName(name);
      conn?.setName(name);
    }}
    onShortcuts={(on) => {
      prefs = { ...prefs, shortcuts: on };
      store.savePrefs(prefs);
    }}
  />
  <Sheet bind:open={menuOpen} title={t.noteOptions}>
    {#if menuNote}
      {@const n = board.notes.find((x) => x.id === menuNote!.id) ?? menuNote}
      <div class="menu">
        {#if !n.hidden}
          <div class="preview" style:--paper={`var(--paper-${board.columns.find((c) => c.id === n.columnId)?.color ?? 'yellow'})`}>
            <p class="note-text">{n.text}</p>
            <p class="by">{n.author ? t.noteBy(n.author) : t.anonymous}</p>
          </div>
        {/if}
        {#if canWrite && (fac || n.mine) && !n.hidden}
          <button
            type="button"
            class="btn"
            onclick={() => {
              menuOpen = false;
              editingId = n.id;
            }}>{t.edit}</button
          >
        {/if}
        {#if canWrite}
          {#if board.columns.length > 1}
          <h3 class="label">{t.moveTo}</h3>
          <div class="move">
            {#each board.columns.filter((c) => c.id !== n.columnId) as c}
              <button
                type="button"
                class="btn"
                aria-label={t.moveToColumn(c.title)}
                onclick={() => {
                  menuOpen = false;
                  moveTo(n, c.id);
                }}
              >
                <span class="dot" style:background={`var(--paper-${c.color})`} aria-hidden="true"></span>{c.title}
              </button>
            {/each}
          </div>
          {/if}
          {#if !n.hidden && board.columns.some((c) => c.actions && c.id !== n.columnId)}
            <button
              type="button"
              class="btn"
              onclick={() => {
                menuOpen = false;
                createAction(n);
              }}>{t.createAction}</button
            >
          {/if}
        {/if}
        {#if canWrite && (fac || n.mine)}
          <button
            type="button"
            class="btn btn-danger"
            onclick={() => {
              menuOpen = false;
              remove(n);
            }}><Icon name="trash" />{t.delete}</button
          >
        {/if}
        {#if board.columns.length > 1}<p class="hint">{t.dragHint}</p>{/if}
      </div>
    {/if}
  </Sheet>
{/if}
<Toasts />

<style>
  .center {
    min-height: 80dvh;
    display: grid;
    place-content: center;
    justify-items: center;
    gap: 16px;
    padding: 24px;
    text-align: center;
    max-width: 52ch;
    margin: 0 auto;
  }
  .bar {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    gap: 8px 16px;
    padding: 8px 12px;
    padding-top: max(8px, env(safe-area-inset-top));
    background: var(--surface);
    border-bottom: 1px solid var(--line);
  }
  .bar > :not(.title):not(.spacer) {
    flex-shrink: 0;
  }
  .brand {
    display: none;
    place-items: center;
    width: 44px;
    height: 44px;
    color: var(--ink);
    flex: none;
  }
  .title {
    margin: 0;
    min-width: 0;
    flex: 0 1 auto;
    font-size: 17px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .spacer {
    flex: 1;
  }
  .soft {
    color: var(--ink-soft);
    white-space: nowrap;
  }
  .presence {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .avatars {
    display: flex;
  }
  .avatars span {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 13px;
    font-weight: 600;
    color: var(--note-ink);
    border: 2px solid var(--surface);
    margin-inline-start: -8px;
  }
  .avatars span:first-child {
    margin-inline-start: 0;
  }
  .desktop-only {
    display: none;
  }
  .votes-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--ink-soft);
    font-weight: 600;
    white-space: nowrap;
  }
  @media (min-width: 640px) {
    .desktop-only {
      display: inline-flex;
    }
    .mobile-only {
      display: none;
    }
    .bar {
      padding: 8px 24px;
    }
    .brand {
      display: grid;
    }
    .title {
      font-size: 20px;
      padding-inline-start: 16px;
      border-inline-start: 1px solid var(--line);
    }
  }

  /* En el móvil, las pestañas de columnas quedan fijas bajo la barra: también son destino al arrastrar. */
  .tools {
    display: contents;
  }
  .chips {
    position: sticky;
    top: calc(61px + env(safe-area-inset-top));
    z-index: 9;
    display: flex;
    gap: 8px;
    align-items: center;
    overflow-x: auto;
    padding: 8px 12px;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    scrollbar-width: thin;
  }
  .chip {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 12px;
    border: 1px solid var(--line);
    border-radius: var(--r-control);
    background: var(--raised);
    cursor: pointer;
  }
  .chip[aria-pressed='true'] {
    border: 2px solid var(--accent);
    padding: 0 11px;
    font-weight: 600;
  }
  :global(.chip.drop-over) {
    outline: 2px dashed var(--accent);
  }
  .count {
    color: var(--ink-soft);
    font-size: 14px;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 2px;
    border: 1px solid var(--border);
    flex: none;
  }
  .filters {
    display: flex;
    gap: 8px 16px;
    align-items: center;
    padding: 8px 12px 0;
  }
  .filters .check {
    flex: 0 1 auto;
    line-height: 1.2;
  }
  .search {
    position: relative;
    flex: 1 1 150px;
    min-width: 0;
    max-width: 320px;
    display: flex;
    align-items: center;
    color: var(--ink-soft);
  }
  .search :global(svg) {
    position: absolute;
    inset-inline-start: 12px;
  }
  .search input {
    padding-inline: 36px;
  }
  .search input::-webkit-search-cancel-button {
    display: none;
  }
  .search .clear {
    position: absolute;
    inset-inline-end: 4px;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border: 0;
    border-radius: var(--r-control);
    background: transparent;
    color: var(--ink-soft);
    cursor: pointer;
  }
  .search .clear :global(svg) {
    position: static;
  }
  .check {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
  }
  .check input {
    width: 20px;
    height: 20px;
    accent-color: var(--accent);
  }
  @media (min-width: 640px) {
    .tools {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 16px;
      padding: 8px 24px 0;
    }
    .chips {
      position: static;
      flex-wrap: wrap;
      overflow: visible;
      padding: 0;
      background: transparent;
      border: 0;
    }
    .chip {
      min-height: 36px;
      gap: 6px;
      padding: 0 10px;
    }
    .chip[aria-pressed='true'] {
      padding: 0 9px;
    }
    .filters {
      padding: 0;
    }
    .filters .check {
      min-height: 36px;
    }
    .search input {
      min-height: 36px;
      padding-block: 4px;
    }
  }

  .notices {
    display: grid;
    gap: 8px;
    padding: 8px 12px 0;
  }
  .notice {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    padding: 8px 12px;
    border-radius: var(--r-control);
    background: var(--surface);
    border: 1px solid var(--line);
  }
  .notice.warn {
    border-color: var(--danger);
  }
  .status-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 12px;
    padding: 8px 12px 0;
  }
  .status-row:has(.status:empty):not(:has(button)) {
    padding-top: 0;
  }
  .status {
    margin: 0;
    color: var(--ink-soft);
  }
  .btn.small {
    min-height: 32px;
    padding: 0 8px;
  }
  @media (min-width: 640px) {
    .notices,
    .status-row {
      padding-inline: 24px;
    }
  }
  .print-title {
    display: none;
  }

  /* Secciones repartidas a lo ancho: en escritorio, una pista por sección (hasta 6 por fila),
     como en un tablero de pared; dentro de cada sección, las notas forman un mosaico. */
  .board {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: flex-start;
    padding: 8px 12px 32px;
    outline: none;
  }
  @media (min-width: 640px) {
    .board {
      gap: 16px;
      padding: 8px 24px 32px;
    }
  }
  @media (min-width: 1024px) {
    .board {
      display: grid;
      grid-template-columns: repeat(var(--cols, 1), minmax(0, 1fr));
      gap: 12px;
    }
  }
  .column {
    flex: 1 1 300px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 0 8px 10px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--r-panel);
  }
  /* La cabecera lleva el color de la sección: se reconoce cada una de un vistazo. */
  .col-head {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
    margin: 0 -8px;
    padding: 4px 6px 4px 12px;
    border-radius: calc(var(--r-panel) - 1px) calc(var(--r-panel) - 1px) 0 0;
    background: var(--sec);
    color: var(--note-ink);
  }
  .col-head .dot {
    display: none;
  }
  .col-head h2 {
    margin: 0;
    min-width: 0;
    font-size: 16px;
    font-weight: 600;
    line-height: 1.25;
  }
  .col-head .count {
    flex: none;
    padding: 0 8px;
    border-radius: var(--r-control);
    background: rgb(255 255 255 / 0.55);
    color: var(--note-ink);
  }
  .col-head .add:not(:hover):not([aria-expanded='true']) {
    border-color: rgb(24 34 45 / 0.4);
    background: rgb(255 255 255 / 0.6);
    color: var(--note-ink);
  }
  .add {
    flex: none;
    margin-inline-start: auto;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border: 1px solid var(--border);
    border-radius: var(--r-control);
    background: var(--raised);
    color: var(--ink);
    cursor: pointer;
  }
  .add:hover,
  .add[aria-expanded='true'] {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--on-accent, #fff);
  }
  @media (pointer: fine) {
    .add {
      width: 32px;
      height: 32px;
    }
  }
  /* Post-its separados: hueco claro entre notas para que cada una se distinga. */
  .notes {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 100px), 1fr));
    align-content: start;
    gap: 8px;
    min-height: 48px;
    padding: 2px;
    border-radius: var(--r-control);
  }
  /* En el móvil, dos notas por fila: el texto se lee sin partir palabras. */
  .board.mobile .notes {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  :global(.notes.drop-over) {
    outline: 2px dashed var(--accent);
    outline-offset: 4px;
  }
  .no-match {
    grid-column: 1 / -1;
    margin: 0;
    padding: 4px 4px 0;
    color: var(--ink-soft);
    font-size: 14px;
  }
  .ghost-note {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 64px;
    border: 1.5px dashed rgb(24 34 45 / 0.35);
    border-radius: var(--r-note);
    background: color-mix(in srgb, var(--paper) 45%, var(--surface));
    color: var(--note-ink);
    font-weight: 600;
    cursor: pointer;
  }
  .ghost-note:hover {
    background: var(--paper);
  }
  @media (prefers-color-scheme: dark) {
    .ghost-note {
      background: color-mix(in srgb, var(--paper) 80%, var(--surface));
    }
  }
  /* Nota nueva: un post-it en blanco del color de la sección, donde se escribe directamente. */
  .draft {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-height: 112px;
    padding: 8px 8px 6px;
    border-radius: var(--r-note);
    background: var(--paper);
    color: var(--note-ink);
    box-shadow: var(--note-shadow);
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .draft textarea,
  .draft input {
    width: 100%;
    border: 0;
    background: transparent;
    color: var(--note-ink);
    font: inherit;
    resize: none;
    outline: none;
  }
  .draft textarea {
    flex: 1;
    min-height: 60px;
    font-size: 15px;
    line-height: 1.3;
    text-align: center;
  }
  .draft input {
    font-size: 13px;
    text-align: center;
    border-top: 1px dashed rgb(24 34 45 / 0.35);
    padding-top: 4px;
  }
  .draft ::placeholder {
    color: var(--note-ink-soft);
    opacity: 1;
  }
  /* En el móvil la nota nueva ocupa dos huecos para escribir cómodo; 16px evita el zoom de iOS al enfocar. */
  .board.mobile .draft {
    grid-column: span 2;
  }
  .board.mobile .draft textarea {
    font-size: 16px;
  }
  .draft-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
  }
  .draft-cancel,
  .draft-add {
    height: 36px;
    border-radius: var(--r-control);
    cursor: pointer;
    color: var(--note-ink);
  }
  .draft-cancel {
    display: grid;
    place-items: center;
    width: 36px;
    border: 0;
    background: transparent;
  }
  .draft-add {
    padding: 0 12px;
    border: 0;
    background: #0b7a63;
    color: #fff;
    font-weight: 600;
  }
  .draft-add:disabled {
    background: rgb(24 34 45 / 0.18);
    color: var(--note-ink-soft);
    cursor: default;
  }
  @media (pointer: fine) {
    .draft-cancel,
    .draft-add {
      height: 28px;
    }
    .draft-cancel {
      width: 28px;
    }
  }

  .menu {
    display: grid;
    gap: 10px;
  }
  .menu .preview {
    padding: 10px 12px;
    border-radius: var(--r-note);
    background: var(--paper);
    color: var(--note-ink);
    box-shadow: var(--note-shadow);
    max-height: 140px;
    overflow: auto;
  }
  .menu .preview p {
    margin: 0;
  }
  .menu .preview .by {
    margin-top: 4px;
    font-size: 13px;
    color: var(--note-ink-soft);
  }
  .menu h3 {
    margin: 8px 0 0;
    font-size: 15px;
  }
  .move {
    display: grid;
    gap: 8px;
  }
  .move .btn {
    justify-content: flex-start;
  }

  /* Modo presentación */
  :global(body.presenting) .bar > :not(.title):not(.spacer):not(.exit-present):not(.timer-slot) {
    display: none;
  }
  :global(body.presenting) .tools,
  :global(body.presenting) .notices,
  :global(body.presenting) .status,
  :global(body.presenting) .add,
  :global(body.presenting) .draft {
    display: none;
  }
  :global(body.presenting) .board {
    padding-inline-end: 212px;
  }
  :global(body.presenting) .board:has(~ .present-qr.small) {
    padding-inline-end: 24px;
  }
  :global(body.presenting .note .more),
  :global(body.presenting .note .vote.zero) {
    display: none;
  }
  :global(body.presenting .note .vote) {
    pointer-events: none;
  }
  :global(body.presenting) .notes {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr));
    gap: 8px;
  }
  :global(body.presenting .note .note-text) {
    font-size: 20px;
  }
  :global(body.presenting) .title {
    font-size: 25px;
  }
  .present-qr {
    position: fixed;
    inset-inline-end: 16px;
    bottom: 16px;
    z-index: 30;
    width: 180px;
    padding: 10px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--r-panel);
    text-align: center;
  }
  .present-qr.small {
    width: 96px;
    padding: 6px;
  }
  .qr-toggle {
    margin-top: 6px;
    min-height: 32px;
    width: 100%;
    border: 0;
    border-radius: var(--r-control);
    background: transparent;
    color: var(--ink-soft);
    font-size: 13px;
    cursor: pointer;
  }
  .qr-toggle:hover {
    background: var(--canvas);
  }
  .present-qr .qr {
    padding: 6px;
    background: #fff;
    border-radius: var(--r-control);
  }
  .present-qr .qr :global(svg) {
    display: block;
    width: 100%;
    height: auto;
  }
  .present-qr p {
    margin: 8px 0 0;
    font-weight: 600;
  }
  @media (max-width: 639px) {
    :global(body.presenting) .board,
    :global(body.presenting) .board:has(~ .present-qr.small) {
      padding-inline-end: 12px;
      padding-bottom: 240px;
    }
    .present-qr {
      width: 160px;
    }
  }

  :global(body.dragging) {
    cursor: grabbing;
    user-select: none;
    -webkit-user-select: none;
  }

  @media print {
    .board {
      display: block;
      overflow: visible;
      padding: 0;
    }
    .column {
      break-inside: avoid;
      border: 0;
      padding: 0 0 16px;
      background: none;
    }
    .print-title {
      display: block;
      font-size: 24px;
      margin: 0 0 16px;
    }
    .notes {
      grid-template-columns: repeat(3, 1fr) !important;
    }
    :global(.note) {
      break-inside: avoid;
      border: 1px solid #999 !important;
    }
    :global(.note .meta button) {
      border: 0 !important;
      background: none !important;
    }
    :global(.note .more) {
      display: none !important;
    }
  }
</style>
