<script lang="ts">
  import { LIMITS, PAPER_COLORS, randomId, type BoardView, type ClientOp, type PaperColor } from '../../shared/protocol';
  import { i18n, LANG_OPTIONS } from '../lib/i18n.svelte';
  import { toasts } from '../lib/toasts.svelte';
  import { router } from '../lib/router.svelte';
  import Sheet from './Sheet.svelte';
  import Icon from './Icon.svelte';

  let {
    open = $bindable(false),
    board,
    selectedColumn,
    myName,
    shortcuts,
    send,
    onShare,
    onExport,
    onRename,
    onShortcuts,
    onPresent
  }: {
    open: boolean;
    board: BoardView;
    selectedColumn: string | null;
    myName: string | null;
    shortcuts: boolean;
    send: (op: ClientOp) => void;
    onShare: () => void;
    onExport: (kind: 'md' | 'csv' | 'xlsx' | 'print', only: string | null) => void;
    onRename: (name: string | null) => void;
    onShortcuts: (on: boolean) => void;
    onPresent: () => void;
  } = $props();

  const t = $derived(i18n.t);
  const fac = $derived(board.role === 'facilitator');
  let onlyColumn = $state(false);
  let customMinutes = $state(15);
  let confirmTitle = $state('');
  let nameDraft = $state('');
  let titleDraft = $state('');

  $effect(() => {
    if (open) {
      nameDraft = myName ?? '';
      titleDraft = board.title;
      confirmTitle = '';
    }
  });

  const colTitle = (id: string) => board.columns.find((c) => c.id === id)?.title ?? board.columns[0]?.title ?? '';

  function commitTitle() {
    const v = titleDraft.trim();
    if (v && v !== board.title) send({ t: 'setTitle', title: v });
  }

  function commitColumn(id: string, value: string) {
    const v = value.trim();
    const c = board.columns.find((x) => x.id === id);
    if (c && v && v !== c.title) send({ t: 'editColumn', id, title: v });
  }

  function addColumn() {
    const used = new Set(board.columns.map((c) => c.color));
    const color = (PAPER_COLORS.find((c) => !used.has(c)) ?? 'yellow') as PaperColor;
    send({ t: 'addColumn', id: randomId(9), title: t.newColumn, color });
  }

  function deleteColumn(id: string) {
    const title = colTitle(id);
    send({ t: 'deleteColumn', id });
    toasts.show(t.columnDeleted(title));
  }
</script>

<Sheet bind:open title={fac ? t.facilitatorMenu : t.boardMenu} side>
  <div class="panel">

    {#if fac}
      <section aria-labelledby="sec-fac">
        <h3 id="sec-fac">{t.facilitation}</h3>
        <button
          type="button"
          class="btn wide"
          class:btn-primary={board.notesHidden}
          onclick={() => send({ t: 'setHidden', hidden: !board.notesHidden })}
        >
          <Icon name={board.notesHidden ? 'eye' : 'eyeOff'} />{board.notesHidden ? t.revealNotes : t.hideNotes}
        </button>

        <div class="group" role="group" aria-labelledby="timer-label">
          <span id="timer-label" class="label">{t.timer}</span>
          <div class="row">
            <button type="button" class="btn" onclick={() => send({ t: 'setTimer', seconds: 300 })}>{t.timerStart(5)}</button>
            <button type="button" class="btn" onclick={() => send({ t: 'setTimer', seconds: 600 })}>{t.timerStart(10)}</button>
            {#if board.timerEndsAt}
              <button type="button" class="btn" onclick={() => send({ t: 'setTimer', seconds: null })}>{t.timerStop}</button>
            {/if}
          </div>
          <div class="row">
            <label class="inline">
              <span>{t.timerCustom}</span>
              <input class="input num" type="number" min="1" max="120" bind:value={customMinutes} />
            </label>
            <button
              type="button"
              class="btn"
              onclick={() => send({ t: 'setTimer', seconds: Math.max(1, Math.min(120, Math.round(customMinutes || 1))) * 60 })}
              >{t.timerStartCustom}</button
            >
          </div>
        </div>

        <div class="field">
          <label for="votes-pp">{t.votesPerPerson}</label>
          <input
            id="votes-pp"
            class="input num"
            type="number"
            min="0"
            max={LIMITS.maxVotesPerPerson}
            value={board.votesPerPerson}
            aria-describedby="votes-pp-hint"
            onchange={(e) => {
              const v = Math.max(0, Math.min(LIMITS.maxVotesPerPerson, Math.round(Number(e.currentTarget.value) || 0)));
              send({ t: 'setVotes', perPerson: v });
            }}
          />
          <p id="votes-pp-hint" class="hint">{t.votesPerPersonHint}</p>
        </div>
        <button
          type="button"
          class="btn"
          onclick={() => {
            send({ t: 'resetVotes' });
            toasts.show(t.votesReset);
          }}>{t.resetVotes}</button
        >
        <button
          type="button"
          class="btn"
          onclick={() => {
            const lock = !board.locked;
            send({ t: 'setLocked', locked: lock });
            toasts.show(lock ? t.boardLocked : t.boardUnlocked);
          }}
        >
          <Icon name="lock" />{board.locked ? t.unlockBoard : t.lockBoard}
        </button>
      </section>
    {/if}

    <section>
      <button type="button" class="btn wide" onclick={onShare}><Icon name="share" />{t.share}</button>
      <button type="button" class="btn wide" aria-describedby="present-hint" onclick={onPresent}>{t.present}</button>
      <p class="hint" id="present-hint">{t.presentHint}</p>
    </section>

    <section aria-labelledby="sec-export">
      <h3 id="sec-export">{t.export}</h3>
      {#if selectedColumn}
        <label class="check">
          <input type="checkbox" bind:checked={onlyColumn} />
          <span>{t.exportOnlyColumn} ({colTitle(selectedColumn)})</span>
        </label>
      {/if}
      <div class="row">
        <button type="button" class="btn" onclick={() => onExport('xlsx', onlyColumn ? selectedColumn : null)}
          ><Icon name="download" />{t.exportExcel}</button
        >
        <button type="button" class="btn" onclick={() => onExport('md', onlyColumn ? selectedColumn : null)}
          ><Icon name="download" />{t.exportMarkdown}</button
        >
        <button type="button" class="btn" onclick={() => onExport('csv', onlyColumn ? selectedColumn : null)}
          ><Icon name="download" />{t.exportCsv}</button
        >
        <button type="button" class="btn" onclick={() => onExport('print', onlyColumn ? selectedColumn : null)}
          >{t.exportPrint}</button
        >
      </div>
    </section>

    {#if fac}
      <section aria-labelledby="sec-cols">
        <h3 id="sec-cols">{t.columns}</h3>
        <div class="field">
          <label for="board-title-edit">{t.boardTitleLabel}</label>
          <input
            id="board-title-edit"
            class="input"
            maxlength={LIMITS.boardTitle}
            bind:value={titleDraft}
            onblur={commitTitle}
            onkeydown={(e) => e.key === 'Enter' && commitTitle()}
          />
        </div>
        <ul class="cols">
          {#each board.columns as c, i (c.id)}
            <li>
              <span class="swatch" style:background={`var(--paper-${c.color})`} aria-hidden="true"></span>
              <label class="visually-hidden" for={`col-${c.id}`}>{t.columnName(i + 1)}</label>
              <input
                id={`col-${c.id}`}
                class="input"
                maxlength={LIMITS.columnTitle}
                value={c.title}
                onblur={(e) => commitColumn(c.id, e.currentTarget.value)}
                onkeydown={(e) => e.key === 'Enter' && commitColumn(c.id, e.currentTarget.value)}
              />
              <div class="controls">
              <label class="visually-hidden" for={`color-${c.id}`}>{t.columnColor(c.title)}</label>
              <select
                id={`color-${c.id}`}
                class="input color"
                value={c.color}
                onchange={(e) => send({ t: 'editColumn', id: c.id, color: e.currentTarget.value as PaperColor })}
              >
                {#each PAPER_COLORS as p}
                  <option value={p}>{t.paper[p]}</option>
                {/each}
              </select>
              <button
                type="button"
                class="btn btn-ghost btn-icon"
                aria-label={t.moveColumnLeft(c.title)}
                disabled={i === 0}
                onclick={() => send({ t: 'moveColumn', id: c.id, index: i - 1 })}><Icon name="left" /></button
              >
              <button
                type="button"
                class="btn btn-ghost btn-icon"
                aria-label={t.moveColumnRight(c.title)}
                disabled={i === board.columns.length - 1}
                onclick={() => send({ t: 'moveColumn', id: c.id, index: i + 1 })}><Icon name="right" /></button
              >
              <button
                type="button"
                class="btn btn-ghost btn-icon"
                aria-label={t.deleteColumn(c.title)}
                disabled={board.columns.length <= 1}
                onclick={() => deleteColumn(c.id)}><Icon name="trash" /></button
              >
              </div>
            </li>
          {/each}
        </ul>
        <button type="button" class="btn" onclick={addColumn} disabled={board.columns.length >= LIMITS.maxColumns}
          ><Icon name="plus" />{t.addColumn}</button
        >
      </section>
    {/if}

    {#if board.trash && (fac || board.trash.length)}
      <section aria-labelledby="sec-trash">
        <h3 id="sec-trash">{t.trash}</h3>
        <p class="hint">{t.trashHint}</p>
        {#if board.trash.length}
          <ul class="trash">
            {#each board.trash as n (n.id)}
              <li>
                <span class="note-text">{n.text}</span>
                <button
                  type="button"
                  class="btn"
                  disabled={board.locked && !fac}
                  onclick={() => {
                    send({ t: 'restoreNote', id: n.id });
                    toasts.show(t.restored);
                  }}>{t.restore}</button
                >
              </li>
            {/each}
          </ul>
        {:else}
          <p>{t.trashEmpty}</p>
        {/if}
      </section>
    {/if}

    <section aria-labelledby="sec-me">
      <h3 id="sec-me">{t.participation}</h3>
      {#if board.role !== 'read'}
        <form
          class="row"
          onsubmit={(e) => {
            e.preventDefault();
            onRename(nameDraft.trim() || null);
            toasts.show(t.nameSaved);
          }}
        >
          <label class="grow field">
            <span class="label">{t.joinNameLabel}</span>
            <input class="input" maxlength={LIMITS.participantName} bind:value={nameDraft} placeholder={t.anonymous} />
          </label>
          <button type="submit" class="btn end">{t.save}</button>
        </form>
      {/if}
      <label class="check">
        <input type="checkbox" checked={shortcuts} onchange={(e) => onShortcuts(e.currentTarget.checked)} />
        <span>{t.shortcutsToggle}</span>
      </label>
      <label class="field">
        <span class="label">{t.languageLabel}</span>
        <select class="input" value={i18n.lang} onchange={(e) => i18n.set(e.currentTarget.value as never)}>
          {#each LANG_OPTIONS as l}
            <option value={l.id}>{l.name}</option>
          {/each}
        </select>
      </label>
    </section>

    {#if fac}
      <section aria-labelledby="sec-danger" class="danger">
        <h3 id="sec-danger">{t.dangerZone}</h3>
        <p class="hint" id="delete-hint">{t.deleteBoardHint(board.notes.length)}</p>
        <label class="visually-hidden" for="confirm-title">{t.deleteBoardConfirmLabel}</label>
        <input
          id="confirm-title"
          class="input"
          bind:value={confirmTitle}
          placeholder={board.title}
          aria-describedby="delete-hint"
          autocomplete="off"
        />
        <button
          type="button"
          class="btn btn-danger"
          disabled={confirmTitle.trim() !== board.title}
          onclick={() => {
            send({ t: 'deleteBoard', confirmTitle: confirmTitle.trim() });
            open = false;
          }}><Icon name="trash" />{t.deleteBoard}</button
        >
      </section>
    {/if}
    <section>
      <a
        class="btn wide"
        href="/"
        onclick={(e) => {
          e.preventDefault();
          open = false;
          router.go('/');
        }}><Icon name="plus" />{t.newBoard}</a
      >
    </section>
  </div>
</Sheet>

<style>
  .panel {
    display: grid;
    gap: 24px;
  }
  section {
    display: grid;
    gap: 10px;
    justify-items: start;
  }
  section > :global(*) {
    max-width: 100%;
  }
  h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
  }
  .wide {
    width: 100%;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: flex-end;
    width: 100%;
  }
  .grow {
    flex: 1;
    min-width: 160px;
  }
  .end {
    align-self: flex-end;
  }
  .inline {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .num {
    width: 96px;
  }
  .group {
    display: grid;
    gap: 8px;
    width: 100%;
  }
  .field {
    width: 100%;
  }
  .check {
    display: flex;
    gap: 10px;
    align-items: center;
    min-height: 44px;
  }
  .check input {
    width: 20px;
    height: 20px;
    accent-color: var(--accent);
    flex: none;
  }
  .cols,
  .trash {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 8px;
    width: 100%;
  }
  .cols li {
    display: grid;
    grid-template-columns: 12px minmax(0, 1fr);
    gap: 4px 8px;
    align-items: center;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--line);
  }
  .cols .controls {
    grid-column: 2;
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .cols .color {
    flex: 1;
    min-width: 0;
  }
  .swatch {
    width: 12px;
    height: 44px;
    border-radius: var(--r-note);
    border: 1px solid var(--border);
  }
  .trash li {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    padding: 8px 8px 8px 12px;
    border: 1px solid var(--line);
    border-radius: var(--r-control);
    background: var(--raised);
  }
  .trash .note-text {
    font-size: 15px;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  .danger {
    padding-top: 16px;
    border-top: 1px solid var(--line);
  }
</style>
