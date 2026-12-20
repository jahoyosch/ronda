<script lang="ts">
  // Hoja "Exportar": se abre desde el botón de la barra del tablero, para cualquier rol.
  import { i18n } from '../lib/i18n.svelte';
  import Sheet from './Sheet.svelte';
  import Icon from './Icon.svelte';

  export type ExportKind = 'md' | 'csv' | 'xlsx' | 'print';

  let {
    open = $bindable(false),
    selectedColumn,
    columnTitle,
    onExport
  }: {
    open: boolean;
    selectedColumn: string | null;
    columnTitle: string;
    onExport: (kind: ExportKind, only: string | null) => void;
  } = $props();

  const t = $derived(i18n.t);
  let onlyColumn = $state(false);

  const formats = $derived<{ kind: ExportKind; name: string; hint: string }[]>([
    { kind: 'xlsx', name: t.exportExcel, hint: t.exportExcelHint },
    { kind: 'print', name: t.exportPrint, hint: t.exportPrintHint },
    { kind: 'csv', name: t.exportCsv, hint: t.exportCsvHint },
    { kind: 'md', name: t.exportMarkdown, hint: t.exportMarkdownHint }
  ]);

  function pick(kind: ExportKind) {
    const only = onlyColumn && selectedColumn ? selectedColumn : null;
    open = false;
    onExport(kind, only);
  }
</script>

<Sheet bind:open title={t.export}>
  <div class="export">
    {#if selectedColumn}
      <label class="check">
        <input type="checkbox" bind:checked={onlyColumn} />
        <span>{t.exportOnlyColumn} ({columnTitle})</span>
      </label>
    {/if}
    <ul>
      {#each formats as f (f.kind)}
        <li>
          <button type="button" class="format" onclick={() => pick(f.kind)}>
            <Icon name="download" />
            <span class="text">
              <span class="name">{f.name}</span>
              <span class="hint">{f.hint}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </div>
</Sheet>

<style>
  .export {
    display: grid;
    gap: 12px;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 8px;
  }
  .format {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    padding: 10px 14px;
    text-align: start;
    font: inherit;
    color: inherit;
    background: var(--raised);
    border: 1px solid var(--border);
    border-radius: var(--r-control);
    cursor: pointer;
  }
  .format :global(svg) {
    flex: none;
    color: var(--accent);
  }
  .format:hover {
    border-color: var(--accent);
  }
  .format:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .text {
    display: grid;
    gap: 2px;
  }
  .name {
    font-weight: 600;
  }
  .hint {
    font-size: 14px;
    color: var(--ink-soft);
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
</style>
