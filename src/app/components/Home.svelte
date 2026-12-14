<script lang="ts">
  import { LIMITS, PAPER_COLORS, TEMPLATE_IDS, randomId, type CreateBoardResponse, type NewColumn, type PaperColor, type TemplateId } from '../../shared/protocol';
  import { TEMPLATES } from '../../shared/templates';
  import { i18n, LANG_OPTIONS } from '../lib/i18n.svelte';
  import { navigate, router } from '../lib/router.svelte';
  import { LEGAL_PATHS } from '../lib/legal';
  import { forgetBoard, lastName, saveBoard, savedBoards, saveIdentity } from '../lib/store';
  import Logo from './Logo.svelte';
  import Icon from './Icon.svelte';
  import Toasts from './Toasts.svelte';
  import SiteFooter from './SiteFooter.svelte';

  const t = $derived(i18n.t);
  const today = $derived(new Intl.DateTimeFormat(i18n.locale, { day: 'numeric', month: 'short' }).format(new Date()));

  let title = $state('');
  let touched = $state(false);
  let template = $state<TemplateId>('retro');
  type Col = NewColumn & { key: string };
  const fromTemplate = (id: TemplateId): Col[] =>
    TEMPLATES[id].map((c) => ({ key: randomId(6), title: c.title[i18n.lang], color: c.color, actions: !!c.actions }));
  let columns = $state<Col[]>(fromTemplate('retro'));
  let columnsTouched = false;
  let colInputs: HTMLInputElement[] = $state([]);

  // Elegir plantilla rellena las columnas, que se ven y se editan aquí mismo.
  function pickTemplate(id: TemplateId) {
    template = id;
    columns = fromTemplate(id);
    columnsTouched = false;
  }
  // Si nadie las ha tocado, siguen al idioma.
  $effect(() => {
    void i18n.lang;
    if (!columnsTouched) columns = fromTemplate(template);
  });

  async function addColumn() {
    const used = new Set(columns.map((c) => c.color));
    const color = (PAPER_COLORS.find((c) => !used.has(c)) ?? 'yellow') as PaperColor;
    columns = [...columns, { key: randomId(6), title: '', color }];
    columnsTouched = true;
    await Promise.resolve();
    colInputs[columns.length - 1]?.focus();
  }

  function removeColumn(i: number) {
    columns = columns.filter((_, j) => j !== i);
    columnsTouched = true;
    colInputs[Math.max(0, i - 1)]?.focus();
  }
  let busy = $state(false);
  let error = $state('');
  let boards = $state(savedBoards());
  let turnstileBox: HTMLDivElement;

  // Valor propuesto que sigue al idioma mientras nadie lo cambie.
  $effect(() => {
    if (!touched) title = t.defaultBoardName(template, today);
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
        body: JSON.stringify({
          title: title.trim() || t.defaultBoardName(template, today),
          template,
          lang: i18n.lang,
          columns: columns
            .map((c) => ({ title: c.title.trim(), color: c.color, actions: c.actions }))
            .filter((c) => c.title),
          turnstileToken: token
        })
      });
      if (!res.ok) {
        error = res.status === 403 ? t.createErrorBot : t.createError;
        return;
      }
      const b = (await res.json()) as CreateBoardResponse;
      saveBoard({
        id: b.id,
        title: title.trim() || t.defaultBoardName(template, today),
        key: b.facilitatorKey,
        role: 'facilitator',
        editKey: b.editKey,
        readKey: b.readKey,
        facilitatorKey: b.facilitatorKey,
        lastOpened: Date.now()
      });
      // Quien crea el tablero entra directo, sin la pregunta del nombre (se cambia luego en el menú).
      const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
      const name = lastName() ?? (i18n.lang === 'en' ? `${pick(t.colors)} ${pick(t.animals)}` : `${pick(t.animals)} ${pick(t.colors)}`);
      saveIdentity(b.id, { pid: randomId(), name, joined: true });
      router.go(`/b/${b.id}?invite=1#k=${b.editKey}`);
    } catch {
      error = t.createError;
    } finally {
      busy = false;
    }
  }

  const fmt = $derived(new Intl.DateTimeFormat(i18n.locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }));

  function remove(id: string) {
    forgetBoard(id);
    boards = savedBoards();
  }

  function link(b: (typeof boards)[number]) {
    return `/b/${b.id}#k=${b.role === 'facilitator' ? (b.editKey ?? b.key) : b.key}`;
  }
  // Anchura de las líneas de cada post-it de la miniatura (decorativa).
  const MINI = [
    { color: 'mint', notes: [90, 70, 85] },
    { color: 'pink', notes: [80, 95] },
    { color: 'sky', notes: [75, 90, 65, 85] },
    { color: 'yellow', notes: [85, 70] }
  ];
</script>

<div class="page">
  <header class="top">
    <a class="brand" href="/" aria-label="Ronda">
      <Logo />
      <span>Ronda</span>
    </a>
    <nav class="nav" aria-label="Ronda">
      <a href="#como-funciona">{t.navHow}</a>
      <a href="#privacidad">{t.navPrivacy}</a>
      <a href="#preguntas">{t.navFaq}</a>
    </nav>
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
      <p class="kicker">{t.heroKicker}</p>
      <h1 id="hero-title">{t.homeTitle}</h1>
      <p class="lead">{t.homeLead}</p>
      <ul class="promises">
        <li><Icon name="check" />{t.promise1}</li>
        <li><Icon name="check" />{t.promise2}</li>
        <li><Icon name="check" />{t.promise3}</li>
      </ul>
      <!-- Miniatura de un tablero: enseña el producto en vez de dejar la mitad de la portada vacía. -->
      <div class="mini" aria-hidden="true">
        {#each MINI as col}
          <div class="mini-col">
            <span class="mini-head" style:background={`var(--paper-${col.color})`}></span>
            {#each col.notes as w}
              <span class="mini-note" style:background={`var(--paper-${col.color})`}><i style:width={`${w}%`}></i><i style:width={`${w - 25}%`}></i></span>
            {/each}
          </div>
        {/each}
      </div>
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
          onfocus={(e) => !touched && e.currentTarget.select()}
          autocomplete="off"
        />
      </div>

      <fieldset>
        <legend class="label">{t.templateLegend}</legend>
        <div class="templates">
          {#each TEMPLATE_IDS as id}
            <label class="tpl" class:on={template === id}>
              <input
                type="radio"
                name="template"
                value={id}
                checked={template === id}
                onchange={() => pickTemplate(id)}
                class="visually-hidden"
              />
              <span class="preview" aria-hidden="true">
                {#each TEMPLATES[id] as c}
                  <span style:background={`var(--paper-${c.color})`}></span>
                {/each}
              </span>
              <span class="tpl-name">{t.templates[id]}</span>
              <span class="tpl-help">{t.templateHelp[id]}</span>
            </label>
          {/each}
        </div>
      </fieldset>

      <fieldset>
        <legend class="label">{t.columnsLegend}</legend>
        <p class="hint" id="cols-hint">{t.columnsHint}</p>
        <ol class="cols">
          {#each columns as c, i (c.key)}
            <li>
              <span class="swatch" style:background={`var(--paper-${c.color})`} aria-hidden="true"></span>
              <label class="visually-hidden" for={`new-col-${c.key}`}>{t.columnName(i + 1)}</label>
              <input
                id={`new-col-${c.key}`}
                class="input"
                maxlength={LIMITS.columnTitle}
                placeholder={t.columnPlaceholder}
                aria-describedby={c.actions ? `act-${c.key}` : undefined}
                bind:value={c.title}
                bind:this={colInputs[i]}
                oninput={() => (columnsTouched = true)}
                autocomplete="off"
              />
              <button
                type="button"
                class="btn btn-ghost btn-icon"
                aria-label={t.removeColumn(c.title)}
                disabled={columns.length <= 1}
                onclick={() => removeColumn(i)}><Icon name="close" /></button
              >
              {#if c.actions}<span class="act hint" id={`act-${c.key}`}>{t.actionsColumnHint}</span>{/if}
            </li>
          {/each}
        </ol>
        <button type="button" class="btn add-col" onclick={addColumn} disabled={columns.length >= LIMITS.maxColumns}>
          <Icon name="plus" />{t.addColumn}
        </button>
      </fieldset>

      <div bind:this={turnstileBox}></div>
      {#if error}
        <p class="error" role="alert">{error}</p>
      {/if}
      <div class="submit-bar">
      <button type="submit" class="btn btn-primary big" disabled={busy || !columns.some((c) => c.title.trim())}>
        {busy ? t.creating : t.createBoard}
      </button>
      <p class="consent">
        {#each t.legalConsent(t.termsLink, t.privacyLink) as part, i}{#if i === 1}<a href={LEGAL_PATHS.terms} onclick={navigate}>{part}</a>{:else if i === 3}<a href={LEGAL_PATHS.privacy} onclick={navigate}>{part}</a>{:else}{part}{/if}{/each}
      </p>
      </div>
    </form>

    {#if boards.length}
    <section class="mine" aria-labelledby="mine-title">
      <h2 id="mine-title">{t.myBoards}</h2>
      <p class="hint">{t.myBoardsHint}</p>
        <ul>
          {#each boards as b (b.id)}
            <li>
              <div class="mine-text">
                <a href={link(b)} onclick={(e) => { e.preventDefault(); router.go(link(b)); }}>{b.title || b.id}</a>
                <span class="meta">
                  {t.boardMeta(fmt.format(new Date(b.lastOpened)), b.notes ?? 0)}{#if b.role === 'facilitator'} · {t.facilitatorBadge}{/if}
                </span>
              </div>
              <button
                type="button"
                class="btn btn-ghost btn-icon"
                aria-label={t.forgetBoard(b.title || b.id)}
                onclick={() => remove(b.id)}><Icon name="close" /></button
              >
            </li>
          {/each}
        </ul>
    </section>
    {/if}
  </main>

  <section id="como-funciona" class="band" aria-labelledby="how-title">
    <h2 id="how-title">{t.howTitle}</h2>
    <p class="band-lead">{t.howLead}</p>
    <ol class="steps">
      {#each t.how as step, i}
        <li>
          <span class="step-n" aria-hidden="true">{i + 1}</span>
          <h3>{step.t}</h3>
          <p>{step.d}</p>
        </li>
      {/each}
    </ol>
  </section>

  <section class="band" aria-labelledby="uses-title">
    <h2 id="uses-title">{t.usesTitle}</h2>
    <ul class="uses">
      {#each t.uses as u, i}
        <li style:--tint={`var(--paper-${['mint', 'yellow', 'sky', 'pink'][i % 4]})`}>
          <h3>{u.t}</h3>
          <p>{u.d}</p>
        </li>
      {/each}
    </ul>
  </section>

  <section id="privacidad" class="band privacy" aria-labelledby="privacy-title">
    <div class="privacy-head">
      <h2 id="privacy-title">{t.privacyTitle}</h2>
      <p class="band-lead">{t.privacyLead}</p>
      <a class="more-link" href={LEGAL_PATHS.privacy} onclick={navigate}>{t.privacyMore}</a>
    </div>
    <ul class="points">
      {#each t.privacyPoints as pt}
        <li>
          <Icon name="check" size={18} />
          <div>
            <h3>{pt.t}</h3>
            <p>{pt.d}</p>
          </div>
        </li>
      {/each}
    </ul>
  </section>

  <section id="preguntas" class="band" aria-labelledby="faq-title">
    <h2 id="faq-title">{t.faqTitle}</h2>
    <div class="faq">
      {#each t.faq as f}
        <details>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      {/each}
    </div>
  </section>

  <SiteFooter />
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
  .top {
    gap: 16px;
  }
  .nav {
    display: none;
    gap: 4px;
    margin-inline-start: auto;
  }
  .nav a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 12px;
    border-radius: var(--r-control);
    color: var(--ink-soft);
    font-weight: 600;
    text-decoration: none;
  }
  .nav a:hover {
    color: var(--ink);
    background: var(--surface);
  }
  @media (min-width: 760px) {
    .nav {
      display: flex;
    }
  }
  .kicker {
    margin: 24px 0 0;
    color: var(--accent);
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.02em;
  }
  .kicker + h1 {
    margin-top: 8px !important;
  }
  .consent {
    margin: 10px 0 0;
    font-size: 13px;
    line-height: 1.4;
    color: var(--ink-soft);
    text-align: center;
  }
  .consent a {
    color: var(--ink);
  }
  /* Secciones informativas bajo el formulario. */
  .band {
    margin-top: 72px;
    scroll-margin-top: 16px;
  }
  .band h2 {
    margin: 0 0 8px;
    font-size: 26px;
    font-weight: 750;
    letter-spacing: -0.01em;
    line-height: 1.2;
  }
  .band-lead {
    margin: 0;
    max-width: 56ch;
    color: var(--ink-soft);
    font-size: 17px;
  }
  .band h3 {
    margin: 0 0 4px;
    font-size: 17px;
    font-weight: 700;
    line-height: 1.3;
  }
  .band p {
    line-height: 1.5;
  }
  .steps {
    display: grid;
    gap: 16px;
    margin: 24px 0 0;
    padding: 0;
    list-style: none;
  }
  .steps li {
    padding: 20px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--r-panel);
  }
  .steps p,
  .uses p,
  .points p {
    margin: 0;
    color: var(--ink-soft);
  }
  .step-n {
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    margin-bottom: 12px;
    border-radius: 50%;
    background: var(--accent);
    color: var(--on-accent);
    font-weight: 750;
  }
  .uses {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 12px;
    margin: 20px 0 0;
    padding: 0;
    list-style: none;
  }
  .uses li {
    padding: 18px 18px 18px 22px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-inline-start: 6px solid var(--tint);
    border-radius: var(--r-control);
  }
  .privacy {
    display: grid;
    gap: 24px;
    padding: 28px 20px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--r-panel);
  }
  .more-link {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    margin-top: 8px;
    color: var(--accent);
    font-weight: 600;
  }
  .points {
    display: grid;
    gap: 20px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .points li {
    display: grid;
    grid-template-columns: 18px 1fr;
    gap: 12px;
  }
  .points li :global(svg) {
    margin-top: 2px;
    color: var(--accent);
  }
  .faq {
    display: grid;
    gap: 8px;
    max-width: 760px;
    margin-top: 20px;
  }
  details {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--r-control);
  }
  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 52px;
    padding: 12px 16px;
    font-weight: 650;
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary::after {
    content: '+';
    flex: none;
    font-size: 22px;
    font-weight: 400;
    line-height: 1;
    color: var(--ink-soft);
  }
  details[open] summary::after {
    content: '−';
  }
  summary:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
    border-radius: var(--r-control);
  }
  details p {
    margin: 0;
    padding: 0 16px 16px;
    color: var(--ink-soft);
    max-width: 66ch;
  }
  @media (min-width: 720px) {
    .steps {
      grid-template-columns: repeat(3, 1fr);
    }
    .privacy {
      grid-template-columns: 1fr 1.3fr;
      gap: 40px;
      padding: 40px;
    }
    .points {
      grid-template-columns: 1fr 1fr;
      gap: 28px 32px;
    }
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
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 15px;
    color: var(--ink-soft);
  }
  .promises li :global(svg) {
    color: var(--accent);
  }
  .mini {
    display: none;
  }
  @media (min-width: 900px) {
    .mini {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
      align-items: start;
      margin-top: 40px;
      padding: 14px;
      border: 1px solid var(--line);
      border-radius: var(--r-panel);
      background: var(--surface);
      box-shadow: 0 8px 24px -12px rgb(24 34 45 / 0.25);
    }
    .mini-col {
      display: grid;
      gap: 8px;
    }
    .mini-head {
      height: 18px;
      border-radius: 6px;
    }
    .mini-note {
      display: grid;
      gap: 6px;
      align-content: start;
      min-height: 64px;
      padding: 10px 8px;
      border-radius: 3px;
      box-shadow: var(--note-shadow);
    }
    .mini-note i {
      display: block;
      height: 5px;
      border-radius: 3px;
      background: rgb(24 34 45 / 0.28);
    }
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
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 8px;
  }
  .cols {
    list-style: none;
    margin: 8px 0;
    padding: 0;
    display: grid;
    gap: 8px;
  }
  .cols li {
    display: grid;
    grid-template-columns: 12px minmax(0, 1fr) 44px;
    gap: 4px 8px;
    align-items: center;
  }
  .cols .act {
    grid-column: 2 / -1;
    font-size: 13px;
  }
  .swatch {
    width: 12px;
    height: 44px;
    border-radius: var(--r-note);
    border: 1px solid var(--border);
  }
  .add-col {
    margin-top: 4px;
  }
  .tpl {
    display: grid;
    gap: 6px;
    align-content: start;
    padding: 8px;
    border: 1px solid var(--line);
    border-radius: var(--r-control);
    background: var(--raised);
    cursor: pointer;
  }
  .tpl.on {
    border: 2px solid var(--accent);
    padding: 7px;
  }
  .tpl:has(input:focus-visible) {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .preview {
    display: flex;
    gap: 3px;
    height: 24px;
  }
  .preview span {
    flex: 1;
    border-radius: var(--r-note);
  }
  .tpl-name {
    font-weight: 600;
    font-size: 14px;
    line-height: 1.25;
  }
  .big {
    width: 100%;
    min-height: 52px;
    font-size: 17px;
  }
  /* En el móvil, "Crear tablero" queda siempre a la vista, pegado abajo mientras se ve el formulario. */
  .submit-bar {
    position: sticky;
    bottom: 0;
    margin: 0 -20px -20px;
    padding: 12px 20px calc(12px + env(safe-area-inset-bottom));
    background: var(--surface);
    border-top: 1px solid var(--line);
    border-radius: 0 0 var(--r-panel) var(--r-panel);
  }
  .tpl-help {
    font-size: 13px;
    line-height: 1.3;
    color: var(--ink-soft);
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
  .mine-text {
    flex: 1;
    min-width: 0;
    display: grid;
    padding: 6px 0;
  }
  .mine-text .meta {
    font-size: 13px;
    color: var(--ink-soft);
  }
  .mine a {
    display: block;
    min-width: 0;
    padding: 2px 0;
    color: var(--ink);
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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
