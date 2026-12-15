<script lang="ts">
  import { i18n, LANG_OPTIONS } from '../lib/i18n.svelte';
  import { navigate } from '../lib/router.svelte';
  import { LEGAL, LEGAL_PATHS, LEGAL_TEXTS } from '../lib/legal';
  import type { LegalBlock } from '../lib/legal/types';
  import Logo from './Logo.svelte';
  import SiteFooter from './SiteFooter.svelte';

  let { page }: { page: 'terms' | 'privacy' } = $props();

  const t = $derived(i18n.t);
  const L = $derived(LEGAL_TEXTS[i18n.lang]);
  const doc = $derived(L[page]);
  const other = $derived(page === 'terms' ? 'privacy' : 'terms');
  const updated = $derived(
    new Intl.DateTimeFormat(i18n.locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${LEGAL.updated}T00:00:00Z`))
  );

  $effect(() => {
    document.title = `${doc.title} · Ronda`;
    return () => (document.title = 'Ronda');
  });

  // Sustituye los marcadores; {email} se parte para poder pintarlo como enlace.
  const fill = (s: string) =>
    s
      .replaceAll('{operator}', LEGAL.operator + (LEGAL.operatorId ? ` (${LEGAL.operatorId})` : ''))
      .replaceAll('{country}', LEGAL.country[i18n.lang])
      .replaceAll('{address}', LEGAL.address)
      .replaceAll('{phone}', LEGAL.phone)
      .split('{email}');
  const isList = (b: LegalBlock): b is string[] => Array.isArray(b);
</script>

{#snippet text(s: string)}
  {#each fill(s) as part, i}{#if i > 0}<a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>{/if}{part}{/each}
{/snippet}

<div class="page">
  <header class="top">
    <a class="brand" href="/" onclick={navigate} aria-label={`Ronda · ${L.back}`}>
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

  <main class="legal">
    {#if !LEGAL.ready}
      <p class="draft" role="note">{L.draft}</p>
    {/if}
    <h1>{doc.title}</h1>
    <p class="updated">{L.updated}: <time datetime={LEGAL.updated}>{updated}</time></p>
    <p class="intro">{@render text(doc.intro)}</p>

    <nav class="toc" aria-label={doc.title}>
      <ol>
        {#each doc.sections as s, i}
          <li><a href={`#s${i + 1}`}>{s.h}</a></li>
        {/each}
      </ol>
    </nav>

    {#each doc.sections as s, i}
      <section aria-labelledby={`s${i + 1}`}>
        <h2 id={`s${i + 1}`}>{i + 1}. {s.h}</h2>
        {#each s.body as b}
          {#if isList(b)}
            <ul>
              {#each b as item}<li>{@render text(item)}</li>{/each}
            </ul>
          {:else}
            <p>{@render text(b)}</p>
          {/if}
        {/each}
      </section>
    {/each}

    <p class="see-also">
      <a href={LEGAL_PATHS[other]} onclick={navigate}>{L.other[other]}</a> ·
      <a href="/" onclick={navigate}>{L.back}</a>
    </p>
  </main>

  <SiteFooter />
</div>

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
  .legal a {
    color: var(--ink);
  }
  .legal {
    max-width: 68ch;
    margin: 0 auto;
    line-height: 1.6;
  }
  h1 {
    margin: 32px 0 4px;
    font-size: 31px;
    font-weight: 750;
    line-height: 1.2;
  }
  .updated {
    margin: 0 0 20px;
    color: var(--ink-soft);
    font-size: 14px;
  }
  .intro {
    font-size: 17px;
  }
  .draft {
    margin: 24px 0 0;
    padding: 10px 14px;
    border: 1px solid var(--danger);
    border-radius: var(--r-control);
    color: var(--danger);
    font-weight: 600;
  }
  .toc {
    margin: 24px 0 8px;
    padding: 12px 20px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--r-panel);
  }
  .toc ol {
    margin: 0;
    padding-inline-start: 20px;
    columns: 2 220px;
    column-gap: 32px;
  }
  .toc li {
    break-inside: avoid;
  }
  .toc a {
    display: inline-block;
    padding: 6px 0;
    color: var(--ink);
  }
  h2 {
    margin: 32px 0 8px;
    font-size: 20px;
    line-height: 1.3;
  }
  section p,
  section ul {
    margin: 0 0 12px;
  }
  section li {
    margin-bottom: 6px;
  }
  .see-also {
    margin-top: 40px;
  }
  .see-also a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
  }
</style>
