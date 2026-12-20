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
  import SocialProof from './SocialProof.svelte';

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
  // Notas de muestra del hero (decorativas): color de papel e inclinación de cada una.
  const SAMPLE = [
    { tone: 'accent', tilt: -3 },
    { tone: 'paper', tilt: 2.5 },
    { tone: 'sky', tilt: 1.5 },
    { tone: 'ink', tilt: -2 }
  ];

  let titleInput: HTMLInputElement;
  // "Crear un tablero gratis" lleva al formulario y deja el cursor en el nombre.
  function goCreate(e: MouseEvent) {
    e.preventDefault();
    const form = document.getElementById('crear');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    form?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    titleInput?.focus({ preventScroll: true });
  }
</script>

<div class="home">
<header class="top">
  <div class="top-in">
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
    <a class="btn btn-primary top-cta" href="#crear" onclick={goCreate}>{t.createBoard}<Icon name="arrowUpRight" /></a>
  </div>
</header>

<div class="page">
<main>
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero-text">
      <p class="kicker">{t.heroKicker}</p>
      <h1 id="hero-title">{t.homeTitle} <span class="accent">{t.homeTitleAccent}</span></h1>
      <p class="lead">{t.homeLead}</p>
      <div class="hero-actions">
        <a class="btn btn-primary hero-cta" href="#crear" onclick={goCreate}>{t.heroCta}<Icon name="arrowUpRight" /></a>
        <a class="btn btn-ghost" href="#como-funciona">{t.heroSecondary}<Icon name="arrowDown" /></a>
      </div>
      <ul class="promises">
        <li><Icon name="check" />{t.promise1}</li>
        <li><Icon name="check" />{t.promise2}</li>
        <li><Icon name="check" />{t.promise3}</li>
      </ul>
      <SocialProof />
    </div>
    <!-- Notas de muestra: enseñan el producto en la primera pantalla. -->
    <div class="samples" aria-hidden="true">
      {#each t.sampleNotes as n, i}
        <div class="sample {SAMPLE[i].tone}" style:--tilt={`${SAMPLE[i].tilt}deg`}>
          <span class="s-col">{n.col}</span>
          <span class="s-text">{n.text}</span>
          {#if n.votes}<span class="s-votes"><Icon name="vote" size={12} />{n.votes}</span>{/if}
        </div>
      {/each}
    </div>
  </section>

  <section id="crear" class="create-wrap" aria-labelledby="create-title">
    <div class="create-intro">
      <h2 id="create-title">{t.createTitle}</h2>
      <p class="band-lead">{t.createLead}</p>
    {#if boards.length}
    <section class="mine" aria-labelledby="mine-title">
      <h3 id="mine-title">{t.myBoards}</h3>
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
    </div>

    <form class="create" onsubmit={create} novalidate>
      <div class="field">
        <label for="board-title">{t.boardNameLabel}</label>
        <input
          id="board-title"
          class="input"
          maxlength="120"
          bind:value={title}
          bind:this={titleInput}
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
        {busy ? t.creating : t.createBoard}{#if !busy}<Icon name="arrowUpRight" />{/if}
      </button>
      <p class="consent">
        {#each t.legalConsent(t.termsLink, t.privacyLink) as part, i}{#if i === 1}<a href={LEGAL_PATHS.terms} onclick={navigate}>{part}</a>{:else if i === 3}<a href={LEGAL_PATHS.privacy} onclick={navigate}>{part}</a>{:else}{part}{/if}{/each}
      </p>
      </div>
    </form>

  </section>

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

  <section id="preguntas" class="band faq-band" aria-labelledby="faq-title">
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

  <section class="closing" aria-labelledby="cta-title">
    <h2 id="cta-title">{t.ctaTitle}</h2>
    <p>{t.ctaLead}</p>
    <a class="btn btn-primary hero-cta" href="#crear" onclick={goCreate}>{t.heroCta}<Icon name="arrowUpRight" /></a>
  </section>
</main>

  <SiteFooter />
</div>
</div>
<Toasts />

<style>
  /* Portada editorial: fondo limpio, titular grande y mucho aire entre secciones. */
  .home {
    --home-bg: #ffffff;
    --home-tint: #eef6f3;
    --pad: clamp(16px, 4vw, 32px);
    background:
      radial-gradient(60rem 36rem at 85% -10%, var(--home-tint), transparent 70%),
      var(--home-bg);
    min-height: 100dvh;
    /* Las notas inclinadas no deben crear desplazamiento lateral en pantallas estrechas. */
    overflow-x: clip;
  }
  @media (prefers-color-scheme: dark) {
    .home {
      --home-bg: #101418;
      --home-tint: #14261f;
    }
  }
  .page {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 var(--pad) 32px;
  }

  /* Cabecera fija y translúcida */
  .top {
    position: sticky;
    top: 0;
    z-index: 10;
    background: color-mix(in srgb, var(--home-bg) 88%, transparent);
    backdrop-filter: saturate(1.4) blur(12px);
    border-bottom: 1px solid color-mix(in srgb, var(--line) 70%, transparent);
  }
  .top-in {
    display: flex;
    align-items: center;
    gap: 12px;
    max-width: 1200px;
    margin: 0 auto;
    padding: 10px var(--pad);
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--ink);
    text-decoration: none;
    font-size: 21px;
    font-weight: 700;
    letter-spacing: -0.03em;
    min-height: 44px;
    margin-inline-end: auto;
  }
  .nav {
    display: none;
    gap: 4px;
  }
  .nav a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 12px;
    border-radius: var(--r-control);
    color: var(--ink);
    font-size: 14px;
    font-weight: 500;
    text-decoration: none;
  }
  .nav a:hover {
    background: var(--surface);
  }
  .lang select {
    width: auto;
    min-height: 40px;
    padding: 4px 8px;
    border-color: transparent;
    background: transparent;
    color: var(--ink-soft);
    font-size: 14px;
  }
  .lang select:hover {
    background: var(--surface);
  }
  .top-cta {
    display: none;
    font-size: 14px;
  }
  @media (min-width: 860px) {
    .nav {
      display: flex;
      position: absolute;
      left: 50%;
      transform: translateX(-50%);
    }
    .top-in {
      position: relative;
    }
    .top-cta {
      display: inline-flex;
    }
  }

  /* Hero */
  .hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 40px;
    padding: clamp(28px, 5vw, 64px) 0 clamp(40px, 6vw, 72px);
  }
  .kicker {
    display: inline-block;
    margin: 0 0 20px;
    padding: 4px 12px;
    border-radius: 999px;
    background: var(--accent-soft);
    color: var(--ink);
    font-size: 13px;
    font-weight: 550;
  }
  .hero h1 {
    margin: 0;
    /* Dos líneas en escritorio ("Piensa en grupo." / "Sin crear cuentas."): deja sitio al contador en la primera pantalla. */
    font-size: clamp(44px, 4.8vw, 72px);
    font-weight: 600;
    line-height: 1;
    letter-spacing: -0.05em;
    max-width: 20ch;
    text-wrap: balance;
  }
  .accent {
    display: block;
    color: var(--accent-text);
  }
  .lead {
    margin: 24px 0 0;
    max-width: 44ch;
    color: var(--ink-soft);
    font-size: clamp(16px, 1.4vw, 18px);
    line-height: 1.65;
  }
  .hero-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
    margin-top: 32px;
  }
  .hero-actions .btn-ghost {
    color: var(--ink);
  }
  .hero-cta {
    min-height: 52px;
    padding: 0 22px;
    border-radius: 10px;
  }
  .promises {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    padding: 0;
    margin: 28px 0 0;
    list-style: none;
  }
  .promises li {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;
    color: var(--ink-soft);
  }
  .promises li :global(svg) {
    color: var(--accent-text);
  }

  /* Notas de muestra inclinadas */
  .samples {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
    align-content: center;
    max-width: 560px;
    width: 100%;
    justify-self: center;
  }
  .sample {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 10px;
    aspect-ratio: 1 / 0.92;
    padding: clamp(14px, 2vw, 22px);
    border-radius: 14px;
    background: var(--raised);
    color: var(--note-ink);
    box-shadow: 0 1px 2px rgb(21 23 28 / 0.06), 0 18px 40px -18px rgb(21 23 28 / 0.35);
    transform: rotate(var(--tilt));
    transition: transform var(--t-300) var(--ease-out);
  }
  .sample:nth-child(2) {
    translate: 0 28px;
  }
  .sample:nth-child(3) {
    translate: 0 -8px;
  }
  .sample:nth-child(4) {
    translate: 0 20px;
  }
  .samples:hover .sample {
    transform: rotate(0deg);
  }
  .sample.accent {
    display: flex;
    background: var(--accent-strong);
    color: #fff;
  }
  .sample.paper {
    background: var(--paper-yellow);
  }
  .sample.sky {
    background: var(--paper-sky);
  }
  .sample.ink {
    background: #15171c;
    color: #f3f5f7;
  }
  .s-col {
    font-size: 12px;
    font-weight: 600;
  }
  .s-text {
    font-family: var(--font-note);
    font-variation-settings: 'CASL' 1;
    font-size: clamp(17px, 2vw, 26px);
    line-height: 1.15;
    letter-spacing: -0.01em;
    overflow-wrap: anywhere;
  }
  .s-votes {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    align-self: flex-start;
    margin-top: auto;
    padding: 2px 8px;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.55);
    color: #15171c;
    font-size: 12px;
    font-weight: 650;
  }
  .sample.accent .s-votes {
    background: rgb(255 255 255 / 0.2);
    color: #fff;
  }
  @media (prefers-color-scheme: dark) {
    .sample.ink {
      background: #232a33;
      border: 1px solid #343d48;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .samples:hover .sample {
      transform: rotate(var(--tilt));
    }
  }

  /* Bloque de creación */
  .create-wrap {
    display: grid;
    gap: 28px;
    scroll-margin-top: 72px;
    padding-top: 24px;
  }
  .create-intro h2,
  .band h2,
  .closing h2 {
    margin: 0 0 12px;
    font-size: clamp(30px, 4vw, 48px);
    font-weight: 600;
    line-height: 1.08;
    letter-spacing: -0.045em;
    text-wrap: balance;
  }
  .band-lead {
    margin: 0;
    max-width: 52ch;
    color: var(--ink-soft);
    font-size: 17px;
    line-height: 1.6;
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

  /* Secciones informativas */
  .band {
    margin-top: clamp(80px, 11vw, 144px);
    scroll-margin-top: 80px;
  }
  .band h3 {
    margin: 0 0 6px;
    font-size: 18px;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.015em;
  }
  .band p {
    line-height: 1.6;
  }
  .steps {
    display: grid;
    gap: 16px;
    margin: 40px 0 0;
    padding: 0;
    list-style: none;
  }
  .steps li {
    padding: 28px;
    background: var(--home-bg);
    border: 1px solid var(--line);
    border-radius: 20px;
  }
  .steps p,
  .uses p {
    margin: 0;
    color: var(--ink-soft);
    font-size: 15px;
  }
  .step-n {
    display: block;
    margin-bottom: 40px;
    color: var(--ink-soft);
    font-size: 14px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  .step-n::before {
    content: '0';
  }
  .uses {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 16px;
    margin: 40px 0 0;
    padding: 0;
    list-style: none;
  }
  .uses li {
    display: flex;
    flex-direction: column;
    min-height: 200px;
    padding: 24px;
    background: var(--tint);
    color: var(--note-ink);
    border-radius: 20px;
  }
  .uses li h3 {
    margin-top: auto;
    font-size: 22px;
    letter-spacing: -0.03em;
  }
  .uses li p {
    color: var(--note-ink-soft);
  }

  /* Privacidad: banda oscura para cambiar de ritmo */
  .privacy {
    display: grid;
    gap: 32px;
    padding: clamp(28px, 5vw, 64px);
    background: #15171c;
    color: #f3f5f7;
    border: 1px solid #2a2f37;
    border-radius: 28px;
  }
  .privacy .band-lead,
  .points p {
    color: #b3bcc6;
  }
  .more-link {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    margin-top: 12px;
    color: #7fe0c4;
    font-weight: 550;
  }
  .points {
    display: grid;
    gap: 24px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .points p {
    margin: 0;
    font-size: 15px;
  }
  .points li {
    display: grid;
    grid-template-columns: 18px 1fr;
    gap: 12px;
  }
  .points li :global(svg) {
    margin-top: 3px;
    color: #7fe0c4;
  }
  .privacy :focus-visible {
    outline-color: #7fe0c4;
  }

  /* Preguntas frecuentes */
  .faq-band {
    display: grid;
    gap: 24px;
  }
  .faq {
    display: grid;
    border-top: 1px solid var(--line);
  }
  details {
    border-bottom: 1px solid var(--line);
  }
  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 64px;
    padding: 16px 4px;
    font-size: 17px;
    font-weight: 550;
    letter-spacing: -0.01em;
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary::after {
    content: '+';
    flex: none;
    font-size: 24px;
    font-weight: 300;
    line-height: 1;
    color: var(--ink-soft);
    transition: transform var(--t-200) var(--ease-out);
  }
  details[open] summary::after {
    transform: rotate(45deg);
  }
  summary:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
    border-radius: var(--r-control);
  }
  details p {
    margin: 0;
    padding: 0 4px 20px;
    color: var(--ink-soft);
    max-width: 66ch;
  }

  /* Cierre */
  .closing {
    display: grid;
    justify-items: center;
    margin-top: clamp(80px, 11vw, 144px);
    padding: clamp(40px, 7vw, 88px) 24px;
    text-align: center;
    border-radius: 28px;
    background:
      radial-gradient(40rem 20rem at 50% 0%, var(--home-tint), transparent 75%),
      var(--surface);
    border: 1px solid var(--line);
  }
  .closing h2 {
    max-width: 16ch;
  }
  .closing p {
    margin: 0 0 28px;
    max-width: 46ch;
    color: var(--ink-soft);
    font-size: 17px;
  }

  @media (min-width: 720px) {
    .steps {
      grid-template-columns: repeat(3, 1fr);
    }
    .privacy {
      grid-template-columns: 1fr 1.3fr;
      gap: 56px;
    }
    .points {
      grid-template-columns: 1fr 1fr;
      gap: 32px 36px;
    }
  }
  @media (min-width: 900px) {
    .hero {
      grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
      align-items: center;
      gap: 56px;
    }
    .create-wrap {
      grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
      align-items: start;
      column-gap: 64px;
    }
    .create-intro {
      position: sticky;
      top: 96px;
    }
    .faq-band {
      grid-template-columns: 0.8fr 1.2fr;
      column-gap: 64px;
    }
  }

  .create {
    display: grid;
    gap: 20px;
    padding: 20px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 20px;
    box-shadow: 0 1px 2px rgb(21 23 28 / 0.04), 0 24px 48px -24px rgb(21 23 28 / 0.18);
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
    font-size: 16px;
    border-radius: 10px;
  }
  /* En el móvil, "Crear tablero" queda siempre a la vista, pegado abajo mientras se ve el formulario. */
  .submit-bar {
    position: sticky;
    bottom: 0;
    margin: 0 -20px -20px;
    padding: 12px 20px calc(12px + env(safe-area-inset-bottom));
    background: var(--surface);
    border-top: 1px solid var(--line);
    border-radius: 0 0 20px 20px;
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
  .mine {
    margin-top: 32px;
  }
  .mine h3 {
    margin: 0 0 4px;
    font-size: 17px;
    font-weight: 600;
  }
  .mine ul {
    list-style: none;
    padding: 0;
    margin: 12px 0 0;
    display: grid;
    gap: 6px;
  }
  .mine li {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-inline-start: 14px;
    background: var(--home-bg);
    border: 1px solid var(--line);
    border-radius: 12px;
  }
  .mine-text {
    flex: 1;
    min-width: 0;
    display: grid;
    padding: 8px 0;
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
    font-weight: 550;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
