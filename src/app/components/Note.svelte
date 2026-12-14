<script lang="ts">
  import { LIMITS, type ColumnView, type NoteView } from '../../shared/protocol';
  import { i18n } from '../lib/i18n.svelte';
  import { draggable, type DropTarget } from '../lib/drag';
  import Icon from './Icon.svelte';

  let {
    note,
    column,
    canWrite,
    canManage,
    votesOn,
    flip = false,
    fresh = false,
    flipDelay = 0,
    ownHidden = false,
    onVote,
    onMenu,
    onSave,
    onDrop,
    onKeyMove,
    editing = false,
    onEditChange
  }: {
    note: NoteView;
    column: ColumnView;
    canWrite: boolean;
    canManage: boolean;
    votesOn: boolean;
    flip?: boolean;
    fresh?: boolean;
    flipDelay?: number;
    ownHidden?: boolean;
    onVote: () => void;
    onMenu: () => void;
    onSave: (text: string, owner: string) => void;
    onDrop: (t: DropTarget) => void;
    onKeyMove: (dir: 'left' | 'right' | 'up' | 'down') => void;
    editing?: boolean;
    onEditChange: (on: boolean) => void;
  } = $props();

  const t = $derived(i18n.t);
  let draft = $state('');
  let ownerDraft = $state('');
  let textarea = $state<HTMLTextAreaElement>();

  $effect(() => {
    if (editing) {
      draft = note.text;
      ownerDraft = note.owner;
      queueMicrotask(() => textarea?.focus());
    }
  });

  function focusSelf() {
    setTimeout(() => document.querySelector<HTMLElement>(`[data-note-id="${note.id}"]`)?.focus(), 0);
  }

  function save() {
    const text = draft.trim();
    if (!text) return;
    onSave(text, ownerDraft.trim());
    onEditChange(false);
    focusSelf();
  }

  function onEditKey(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onEditChange(false);
      focusSelf();
    } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      save();
    }
  }

  function onKey(e: KeyboardEvent) {
    if (e.target !== e.currentTarget) return;
    if (e.altKey && e.key.startsWith('Arrow') && canWrite) {
      e.preventDefault();
      onKeyMove(e.key.slice(5).toLowerCase() as 'left' | 'right' | 'up' | 'down');
    } else if (e.key === 'Enter' && canManage && !note.hidden) {
      e.preventDefault();
      onEditChange(true);
    }
  }
</script>

{#if note.hidden}
  <article
    class="note hidden"
    style:--paper={`var(--paper-${column.color})`}
    data-note-id={note.id}
    tabindex="-1"
    aria-label={t.hiddenNote}
    use:draggable={{ noteId: note.id, onDrop }}
    data-drag-disabled={!canWrite}
  >
    <Icon name="eyeOff" size={16} />
  </article>
{:else}
  <!-- Patrón "feed" de ARIA: cada nota es un artículo enfocable que se recorre con las flechas. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <article
    class="note"
    class:flip
    class:fresh
    class:mine-hidden={ownHidden}
    class:pending={note.pending}
    class:editing
    style:--paper={`var(--paper-${column.color})`}
    style:animation-delay={flip ? `${flipDelay}ms` : undefined}
    data-note-id={note.id}
    title={note.author ? t.noteBy(note.author) : undefined}
    tabindex="0"
    aria-label={t.noteAria(note.text, note.votes, note.author, column.title)}
    onkeydown={onKey}
    use:draggable={{ noteId: note.id, onDrop }}
    data-drag-disabled={!canWrite || editing}
  >
    {#if editing}
      <div class="edit">
        <label class="visually-hidden" for={`edit-${note.id}`}>{t.edit}</label>
        <textarea
          id={`edit-${note.id}`}
          class="input note-text"
          rows="3"
          maxlength={LIMITS.noteText}
          bind:this={textarea}
          bind:value={draft}
          onkeydown={onEditKey}
        ></textarea>
        {#if column.actions}
          <label class="owner-field">
            <span>{t.ownerLabel}</span>
            <input class="input" maxlength={LIMITS.ownerText} bind:value={ownerDraft} onkeydown={onEditKey} />
          </label>
        {/if}
        <div class="edit-actions">
          <button type="button" class="btn btn-ghost" onclick={() => { onEditChange(false); focusSelf(); }}>{t.cancel}</button>
          <button type="button" class="btn btn-primary" onclick={save} disabled={!draft.trim()}>{t.save}</button>
        </div>
      </div>
    {:else}
      <p class="note-text text" aria-hidden="true">{note.text}</p>
      {#if ownHidden}
        <p class="own-hint">{t.yourHiddenNote}</p>
      {/if}
      {#if note.owner}
        <p class="owner" aria-hidden="true">{t.ownerPrefix(note.owner)}</p>
      {/if}
      <div class="meta">
        <span class="author" class:show={note.pending} aria-hidden="true">
          {#if note.pending}{t.pending}{:else}{note.author ?? t.anonymous}{/if}
        </span>
        {#if votesOn || note.votes > 0}
          <button
            type="button"
            class="vote tabular"
            class:on={note.myVote}
            class:zero={note.votes === 0}
            aria-pressed={note.myVote}
            aria-label={note.myVote ? t.unvote(note.votes) : t.vote(note.votes)}
            disabled={!canWrite || !votesOn || note.pending}
            onclick={onVote}
          >
            <Icon name="vote" size={14} />{note.votes}
          </button>
        {/if}
        <button type="button" class="more" aria-label={t.noteOptions} onclick={onMenu} disabled={note.pending}>
          <Icon name="more" size={16} />
        </button>
      </div>
    {/if}
  </article>
{/if}

<style>
  /* Nota en mosaico: compacta, texto a la izquierda y los votos abajo, como una nota adhesiva. */
  .note {
    container-type: inline-size;
    position: relative;
    display: flex;
    flex-direction: column;
    min-height: 64px;
    padding: 7px 8px 3px;
    border-radius: var(--r-note);
    background: var(--paper);
    color: var(--note-ink);
    border: 1px solid rgb(24 34 45 / 0.14);
    box-shadow: var(--note-shadow);
    touch-action: manipulation;
    -webkit-touch-callout: none;
    user-select: none;
    -webkit-user-select: none;
    cursor: grab;
  }
  /* Al editar, la nota ocupa toda la fila de su sección para escribir con comodidad. */
  .note.editing {
    grid-column: 1 / -1;
  }
  .note:focus-visible {
    outline-offset: 3px;
  }
  .note.pending {
    opacity: 0.75;
  }
  /* Oculta: una tira corta con el color de su sección, para no llenar el tablero de cajas grises. */
  .note.hidden {
    flex-direction: row;
    min-height: 34px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px dashed var(--border);
    background-color: color-mix(in srgb, var(--paper) 50%, var(--hidden-bg));
    background-image: repeating-linear-gradient(45deg, transparent 0 8px, rgb(24 34 45 / 0.05) 8px 16px);
    color: var(--ink-soft);
    box-shadow: none;
  }
  .text {
    flex: 1;
    margin: 0 0 4px;
    font-size: 15px;
    line-height: 1.3;
    text-align: start;
    overflow-wrap: break-word;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 7;
    line-clamp: 7;
    overflow: hidden;
  }
  .mine-hidden {
    border: 1px dashed var(--note-ink-soft);
  }
  .own-hint {
    margin: -2px 0 4px;
    text-align: center;
    font-size: 13px;
    color: var(--note-ink-soft);
  }
  .owner {
    margin: -2px 0 4px;
    text-align: center;
    font-size: 13px;
    font-weight: 600;
    color: var(--note-ink-soft);
  }
  .meta {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  /* El autor no se pinta en el tablero (está en el título y en el menú de la nota);
     el hueco sirve de separador y muestra «Pendiente de enviar» cuando toca. */
  .author {
    order: 1;
    flex: 1;
    min-width: 0;
    visibility: hidden;
    text-align: center;
    font-size: 12px;
    color: var(--note-ink-soft);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .vote,
  .more {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 40px;
    min-width: 44px;
    border-radius: var(--r-control);
    color: var(--note-ink);
    cursor: pointer;
  }
  .vote {
    order: 0;
    gap: 4px;
    padding: 0 8px;
    border: 1px solid rgb(24 34 45 / 0.35);
    background: rgb(255 255 255 / 0.35);
    font-weight: 600;
  }
  /* Tu voto: relleno de acento, se distingue de un vistazo. */
  .vote.on {
    border: 1px solid #0b7a63;
    background: #0b7a63;
    color: #fff;
  }
  .vote:disabled {
    cursor: default;
  }
  /* Sin votos, el botón no compite con el texto. */
  .vote.zero {
    border-color: transparent;
    background: transparent;
    color: var(--note-ink-soft);
  }
  .more {
    order: 2;
    margin-inline-start: auto;
    width: 40px;
    min-width: 40px;
    border: 0;
    background: transparent;
  }
  .vote:focus-visible,
  .more:focus-visible {
    outline-color: #0b7a63;
  }
  @media (pointer: fine) {
    .text {
      font-size: 14px;
    }
    .vote,
    .more {
      height: 24px;
    }
    /* Con ratón, el voto a 0 y el menú aparecen al pasar por encima o al enfocar la nota. */
    .note:not(:hover):not(:focus-within) .vote.zero,
    .note:not(:hover):not(:focus-within) .more {
      opacity: 0;
    }
    .vote {
      min-width: 40px;
    }
    .more {
      width: 28px;
      min-width: 28px;
    }
  }
  /* En notas estrechas (tres por fila en el móvil) se quita el autor y el texto se ajusta. */
  .author.show {
    visibility: visible;
  }
  @container (max-width: 130px) {
    .author.show {
      visibility: hidden;
    }
    .text {
      font-size: 13.5px;
      hyphens: auto;
      hyphenate-limit-chars: 10 4 4;
    }
    .vote {
      padding: 0 6px;
    }
  }
  .edit {
    display: grid;
    gap: 8px;
  }
  .edit textarea {
    background: rgb(255 255 255 / 0.85);
    color: var(--note-ink);
  }
  .owner-field {
    display: grid;
    gap: 4px;
    font-size: 14px;
    font-weight: 600;
  }
  .owner-field input {
    background: rgb(255 255 255 / 0.85);
    color: var(--note-ink);
  }
  .edit-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
  .edit-actions .btn-ghost {
    color: var(--note-ink);
  }
  :global(.note.drag-source) {
    opacity: 0.35;
  }
  :global(.drag-ghost) {
    box-shadow: 0 12px 28px rgb(12 18 24 / 0.28) !important;
    cursor: grabbing;
    transition: none;
  }
  .fresh {
    animation: arrive var(--t-200) var(--ease-out) both;
  }
  .flip {
    animation: flip var(--t-300) var(--ease-out) both;
  }
  @keyframes arrive {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
  }
  @keyframes flip {
    from {
      transform: perspective(600px) rotateY(90deg);
      opacity: 0.4;
    }
    to {
      transform: none;
      opacity: 1;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .flip,
    .fresh {
      animation-name: appear;
      animation-delay: 0ms !important;
    }
    @keyframes appear {
      from {
        opacity: 0;
      }
    }
  }
</style>
