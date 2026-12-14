<script lang="ts">
  import type { Role } from '../../shared/protocol';
  import { i18n } from '../lib/i18n.svelte';
  import { qrSvg } from '../lib/qr';
  import { toasts } from '../lib/toasts.svelte';
  import Sheet from './Sheet.svelte';
  import Icon from './Icon.svelte';
  import { download, slug } from '../lib/export';

  let {
    open = $bindable(false),
    boardId,
    role,
    myKey,
    editKey,
    readKey,
    facilitatorKey,
    onRotate,
    returnFocus,
    boardTitle,
    onPresent
  }: {
    open: boolean;
    boardId: string;
    role: Role;
    myKey: string;
    editKey?: string;
    readKey?: string;
    facilitatorKey?: string;
    onRotate: (which: 'edit' | 'read') => void;
    returnFocus?: () => HTMLElement | null | undefined;
    boardTitle: string;
    onPresent: () => void;
  } = $props();
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator;

  async function shareNative() {
    try {
      await navigator.share({ title: boardTitle, url });
    } catch {
      /* cancelado */
    }
  }

  function downloadFac() {
    download(`${slug(boardTitle)}-facilitador.txt`, t.facFileText(boardTitle, facUrl), 'text/plain;charset=utf-8');
  }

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

<Sheet bind:open title={t.shareTitle} {returnFocus}>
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
      {#if canShare}
        <button type="button" class="btn" onclick={shareNative}><Icon name="share" />{t.shareSystem}</button>
      {/if}
    </div>
    <!-- Lo único irrecuperable va arriba: el enlace de facilitador. -->
    {#if fac && facUrl}
      <section class="fac" aria-labelledby="fac-title">
        <h3 id="fac-title">{t.saveFacTitle}</h3>
        <p class="hint">{t.saveFacHint}</p>
        <div class="row">
          <label class="visually-hidden" for="fac-url">{t.facilitatorLink}</label>
          <input id="fac-url" class="input" readonly value={facUrl} onfocus={(e) => e.currentTarget.select()} />
        </div>
        <div class="row">
          <button type="button" class="btn" onclick={() => copy(facUrl)}><Icon name="copy" />{t.copyLink}</button>
          <button type="button" class="btn" onclick={downloadFac}><Icon name="download" />{t.downloadLink}</button>
        </div>
        <p class="hint">{t.facilitatorLinkHint}</p>
      </section>
    {/if}
    {#if svg}
      <div class="qr" role="img" aria-label={t.qrAlt}>{@html svg}</div>
      <button type="button" class="btn" aria-describedby="share-present-hint" onclick={onPresent}>{t.present}</button>
      <p class="hint" id="share-present-hint">{t.presentHint}</p>
    {/if}
    {#if fac}
      <div class="rotate">
        <button type="button" class="btn" onclick={() => onRotate(readOnly ? 'read' : 'edit')}>{t.changeLink}</button>
        <p class="hint">{t.changeLinkHint}</p>
      </div>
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
  .fac {
    display: grid;
    gap: 8px;
    padding: 12px;
    border: 1px solid var(--line);
    border-radius: var(--r-control);
    background: var(--raised);
  }
  .fac h3 {
    margin: 0;
    font-size: 16px;
  }
  .row {
    flex-wrap: wrap;
  }
  .share > .btn {
    justify-self: start;
  }
</style>
