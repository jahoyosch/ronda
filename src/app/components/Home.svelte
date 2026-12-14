<script lang="ts">
  import { TEMPLATE_IDS, type CreateBoardResponse, type TemplateId } from '../../shared/protocol';
  import { TEMPLATES } from '../../shared/templates';
  import { i18n, LANG_OPTIONS } from '../lib/i18n.svelte';
  import { router } from '../lib/router.svelte';
  import { forgetBoard, saveBoard, savedBoards } from '../lib/store';
  import Logo from './Logo.svelte';
  import Icon from './Icon.svelte';
  import Toasts from './Toasts.svelte';

  const t = $derived(i18n.t);
  const today = $derived(new Intl.DateTimeFormat(i18n.locale, { day: 'numeric', month: 'short' }).format(new Date()));

  let title = $state('');
  let touched = $state(false);
  let template = $state<TemplateId>('retro');
  let busy = $state(false);
  let error = $state('');
  let boards = $state(savedBoards());
  let turnstileBox: HTMLDivElement;

  // Valor propuesto que sigue al idioma mientras nadie lo cambie.
  $effect(() => {
    if (!touched) title = t.defaultBoardName(today);
  });

  async function turnstileToken(): Promise<string | undefined> {
    const cfg = (await fetch('/api/config').then((r) => r.json())) as { turnstileSiteKey: string | null };
    if (!cfg.turnstileSiteKey) return undefined;
    const w = window as unknown as { turnstile?: any };
    if (!w.turnstile) {
      await new Promise<void>((ok, ko) => {
        const s = document.createElement('script');
        s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        s.onload = () => ok();
        s.onerror = () => ko(new Error('turnstile'));
        document.head.appendChild(s);
      });
    }
    return new Promise((ok, ko) => {
      w.turnstile.render(turnstileBox, {
        sitekey: cfg.turnstileSiteKey,
        appearance: 'interaction-only',
        language: i18n.lang,
        callback: (token: string) => ok(token),
        'error-callback': () => ko(new Error('turnstile'))
      });
    });
  }

  async function create(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    busy = true;
    error = '';
    try {
      let token: string | undefined;
      try {
        token = await turnstileToken();
      } catch {
        error = t.createErrorBot;
        return;
      }
      const res = await fetch('/api/boards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim() || t.defaultBoardName(today), template, lang: i18n.lang, turnstileToken: token })
      });
      if (!res.ok) {
        error = res.status === 403 ? t.createErrorBot : t.createError;
        return;
      }
      const b = (await res.json()) as CreateBoardResponse;
      saveBoard({
        id: b.id,
        title: title.trim(),
        key: b.facilitatorKey,
        role: 'facilitator',
        editKey: b.editKey,
        readKey: b.readKey,
        facilitatorKey: b.facilitatorKey,
        lastOpened: Date.now()
      });
      router.go(`/b/${b.id}?invite=1#k=${b.editKey}`);
    } catch {
      error = t.createError;
    } finally {
      busy = false;
    }
  }

  function remove(id: string) {
    forgetBoard(id);
    boards = savedBoards();
  }

  function link(b: (typeof boards)[number]) {
    return `/b/${b.id}#k=${b.role === 'facilitator' ? (b.editKey ?? b.key) : b.key}`;
  }
</script>

<div class="page">
  <header class="top">
    <a class="brand" href="/" aria-label="Ronda">
      <Logo />
      <span>Ronda</span>
    </a>
    <label class="lang">
      <span class="visually-hidden">{t.languageLabel}</span>
      <select class="input" value={i18n.lang} onchange={(e) => i18n.set(e.currentTarget.value as never)}>
        {#each LANG_OPTIONS as l}
          <option value={l.id}>{l.name}</option>
        {/each}
      </select>
    </label>
  </header>

  <main>
    <section class="hero" aria-labelledby="hero-title">
      <h1 id="hero-title">{t.homeTitle}</h1>
      <p class="lead">{t.homeLead}</p>
      <ul class="promises">
        <li>{t.promise1}</li>
        <li>{t.promise2}</li>
        <li>{t.promise3}</li>
      </ul>
    </section>

    <form class="create" onsubmit={create} novalidate>
      <div class="field">
        <label for="board-title">{t.boardNameLabel}</label>
        <input
          id="board-title"
          class="input"
          maxlength="120"
          bind:value={title}
          oninput={() => (touched = true)}
          autocomplete="off"
        />
      </div>

      <fieldset>
        <legend class="label">{t.templateLegend}</legend>
        <div class="templates">
          {#each TEMPLATE_IDS as id}
            <label class="tpl" class:on={template === id}>
              <input type="radio" name="template" value={id} bind:group={template} class="visually-hidden" />
              <span class="preview" aria-hidden="true">
                {#each TEMPLATES[id] as c}
                  <span style:background={`var(--paper-${c.color})`}></span>
                {/each}
              </span>
              <span class="tpl-name">{t.templates[id]}</span>
              <span class="tpl-cols">{TEMPLATES[id].map((c) => c.title[i18n.lang]).join(' · ')}</span>
            </label>
          {/each}
        </div>
      </fieldset>

      <div bind:this={turnstileBox}></div>
      {#if error}
        <p class="error" role="alert">{error}</p>
      {/if}
      <button type="submit" class="btn btn-primary big" disabled={busy}>
        {busy ? t.creating : t.createBoard}
      </button>
    </form>

    <section class="mine" aria-labelledby="mine-title">
      <h2 id="mine-title">{t.myBoards}</h2>
      <p class="hint">{t.myBoardsHint}</p>
      {#if boards.length}
        <ul>
          {#each boards as b (b.id)}
            <li>
              <a href={link(b)} onclick={(e) => { e.preventDefault(); router.go(link(b)); }}>{b.title || b.id}</a>
              {#if b.role === 'facilitator'}<span class="badge">{t.facilitatorBadge}</span>{/if}
              <button
                type="button"
                class="btn btn-ghost btn-icon"
                aria-label={t.forgetBoard(b.title || b.id)}
                onclick={() => remove(b.id)}><Icon name="close" /></button
              >
            </li>
          {/each}
        </ul>
      {:else}
        <p class="empty">{t.myBoardsEmpty}</p>
      {/if}
    </section>
  </main>

  <footer>
    <p>{t.footerPrivacy}</p>
  </footer>
</div>
<Toasts />

<style>
  .page {
    max-width: 1080px;
    margin: 0 auto;
    padding: 0 16px 32px;
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 0;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--ink);
    text-decoration: none;
    font-size: 20px;
    font-weight: 750;
    min-height: 44px;
  }
  .lang select {
    width: auto;
  }
  main {
    display: grid;
    gap: 24px;
  }
  .hero h1 {
    margin: 24px 0 12px;
    font-size: 31px;
    font-weight: 750;
    letter-spacing: -0.01em;
    max-width: 18ch;
  }
  .lead {
    margin: 0;
    max-width: 52ch;
    color: var(--ink-soft);
    font-size: 17px;
  }
  .promises {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 0;
    margin: 16px 0 0;
    list-style: none;
  }
  .promises li {
    padding: 4px 10px;
    border: 1px solid var(--line);
    border-radius: var(--r-control);
    background: var(--surface);
    font-size: 14px;
  }
  .create {
    display: grid;
    gap: 20px;
    padding: 20px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--r-panel);
  }
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }
  legend {
    margin-bottom: 8px;
  }
  .templates {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 8px;
  }
  .tpl {
    display: grid;
    gap: 6px;
    padding: 10px;
    border: 1px solid var(--line);
    border-radius: var(--r-control);
    background: var(--raised);
    cursor: pointer;
  }
  .tpl.on {
    border: 2px solid var(--accent);
    padding: 9px;
  }
  .tpl:has(input:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .preview {
    display: flex;
    gap: 3px;
    height: 36px;
  }
  .preview span {
    flex: 1;
    border-radius: var(--r-note);
  }
  .tpl-name {
    font-weight: 600;
  }
  .tpl-cols {
    font-size: 13px;
    color: var(--ink-soft);
  }
  .big {
    min-height: 52px;
    font-size: 17px;
  }
  .error {
    margin: 0;
    color: var(--danger);
    font-weight: 600;
  }
  .mine h2 {
    margin: 8px 0 4px;
    font-size: 20px;
  }
  .mine ul {
    list-style: none;
    padding: 0;
    margin: 12px 0 0;
    display: grid;
    gap: 4px;
  }
  .mine li {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-inline-start: 12px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--r-control);
  }
  .mine a {
    flex: 1;
    min-width: 0;
    padding: 10px 0;
    color: var(--ink);
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .badge {
    font-size: 13px;
    color: var(--ink-soft);
  }
  .empty {
    color: var(--ink-soft);
  }
  footer {
    margin-top: 32px;
    color: var(--ink-soft);
    font-size: 14px;
  }
  @media (min-width: 900px) {
    main {
      grid-template-columns: 1fr 1.2fr;
      align-items: start;
      column-gap: 48px;
    }
    .hero h1 {
      margin-top: 48px;
    }
    .mine {
      grid-column: 1 / -1;
    }
  }
</style>
