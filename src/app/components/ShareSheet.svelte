<script lang="ts">
  import type { Role } from '../../shared/protocol';
  import { i18n } from '../lib/i18n.svelte';
  import { qrSvg } from '../lib/qr';
  import { toasts } from '../lib/toasts.svelte';
  import Sheet from './Sheet.svelte';
  import Icon from './Icon.svelte';

  let {
    open = $bindable(false),
    boardId,
    role,
    myKey,
    editKey,
    readKey,
    facilitatorKey,
    onRotate
  }: {
    open: boolean;
    boardId: string;
    role: Role;
    myKey: string;
    editKey?: string;
    readKey?: string;
    facilitatorKey?: string;
    onRotate: (which: 'edit' | 'read') => void;
  } = $props();

  const t = $derived(i18n.t);
  let readOnly = $state(false);
  const fac = $derived(role === 'facilitator');
  const key = $derived(fac ? (readOnly ? readKey : editKey) : myKey);
  const url = $derived(key ? `${location.origin}/b/${boardId}#k=${key}` : '');
  const facUrl = $derived(facilitatorKey ? `${location.origin}/b/${boardId}#k=${facilitatorKey}` : '');
  const svg = $derived(url ? qrSvg(url) : '');

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toasts.show(t.copied);
    } catch {
      toasts.show(t.copyFailed, { tone: 'error' });
    }
  }
</script>

<Sheet bind:open title={t.shareTitle}>
  <div class="share">
    {#if fac}
      <label class="switch">
        <input type="checkbox" role="switch" bind:checked={readOnly} />
        <span>{t.readOnlySwitch}</span>
      </label>
    {/if}
    <div class="field">
      <label for="share-url">{fac ? (readOnly ? t.readLink : t.editLink) : role === 'read' ? t.readLink : t.editLink}</label>
      <div class="row">
        <input id="share-url" class="input" readonly value={url} onfocus={(e) => e.currentTarget.select()} />
        <button type="button" class="btn btn-primary" onclick={() => copy(url)}><Icon name="copy" />{t.copyLink}</button>
      </div>
    </div>
    {#if svg}
      <div class="qr" role="img" aria-label={t.qrAlt}>{@html svg}</div>
    {/if}
    {#if fac}
      <div class="rotate">
        <button type="button" class="btn" onclick={() => onRotate(readOnly ? 'read' : 'edit')}>{t.changeLink}</button>
        <p class="hint">{t.changeLinkHint}</p>
      </div>
      {#if facUrl}
        <details>
          <summary>{t.facilitatorLink}</summary>
          <p class="hint">{t.facilitatorLinkHint}</p>
          <div class="row">
            <label class="visually-hidden" for="fac-url">{t.facilitatorLink}</label>
            <input id="fac-url" class="input" readonly value={facUrl} onfocus={(e) => e.currentTarget.select()} />
            <button type="button" class="btn" onclick={() => copy(facUrl)}>{t.copyLink}</button>
          </div>
        </details>
      {/if}
    {:else if role === 'edit'}
      <p class="hint">{t.noReadKey}</p>
    {/if}
  </div>
</Sheet>

<style>
  .share {
    display: grid;
    gap: 16px;
  }
  .row {
    display: flex;
    gap: 8px;
  }
  .row .input {
    min-width: 0;
    flex: 1;
    font-size: 14px;
  }
  .qr {
    width: min(280px, 100%);
    margin: 0 auto;
    padding: 8px;
    background: #fff;
    border-radius: var(--r-control);
  }
  .qr :global(svg) {
    display: block;
    width: 100%;
    height: auto;
  }
  .switch {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 44px;
    font-weight: 600;
  }
  .switch input {
    width: 20px;
    height: 20px;
    accent-color: var(--accent);
  }
  .rotate {
    display: grid;
    gap: 6px;
    justify-items: start;
  }
  details summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    cursor: pointer;
    font-weight: 600;
  }
  details .hint {
    margin-bottom: 8px;
  }
</style>
