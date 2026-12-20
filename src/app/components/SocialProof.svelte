<script lang="ts">
  // Contador de la portada: cuántas ideas, tableros, votos y personas lleva Ronda.
  // Cifras reales de /api/stats; se actualiza cada minuto mientras la página está a la vista.
  import { onMount } from 'svelte';
  import { i18n } from '../lib/i18n.svelte';
  import Icon from './Icon.svelte';

  // El servidor manda null en lo que aún no llega a 1.000, así las cifras pequeñas no se ven ni en la API.
  type Counts = { boards: number | null; notes: number | null; votes: number | null; people: number | null };
  type Snapshot = { total: Counts; at: number };

  // "+N desde que abriste esta página" solo si N demuestra movimiento de verdad.
  const MIN_SINCE = 10;
  const EVERY_MS = 60_000;
  const PAPERS = ['yellow', 'mint', 'sky', 'pink', 'peach', 'lavender'];

  const t = $derived(i18n.t);
  const nf = $derived(new Intl.NumberFormat(i18n.locale));
  const compact = $derived(new Intl.NumberFormat(i18n.locale, { notation: 'compact', maximumFractionDigits: 1 }));

  let data = $state<Snapshot | null>(null);
  let firstNotes = $state<number | null>(null);
  let rolled = $state(false);
  let box: HTMLElement | undefined = $state();

  const show = $derived(!!data && (data.total.notes ?? 0) > 0);
  const since = $derived(data?.total.notes && firstNotes !== null ? data.total.notes - firstNotes : 0);

  // Cifras y separadores tal como los escribe cada idioma (37.101.037, 37,101,037, 37 101 037…).
  // `pos` cuenta desde las unidades, así un rodillo sigue siendo el mismo aunque crezca el número.
  type Part = { digit: true; v: number; pos: number } | { digit: false; v: string };
  const parts = $derived.by((): Part[] => {
    if (!data?.total.notes) return [];
    const raw = nf.formatToParts(data.total.notes);
    let left = raw.filter((p) => p.type === 'integer').reduce((a, p) => a + p.value.length, 0);
    return raw.flatMap((p): Part[] =>
      p.type === 'integer' ? [...p.value].map((c) => ({ digit: true, v: Number(c), pos: --left })) : [{ digit: false, v: p.value }]
    );
  });

  const digitCount = $derived(parts.filter((p) => p.digit).length);

  async function load() {
    try {
      const r = await fetch('/api/stats');
      if (!r.ok) return;
      const s = (await r.json()) as Snapshot;
      if (!s?.total) return;
      data = s;
      if (firstNotes === null && s.total.notes) firstNotes = s.total.notes;
    } catch {
      /* Sin contador si falla: la portada funciona igual. */
    }
  }

  onMount(() => {
    load();
    const timer = setInterval(() => document.visibilityState === 'visible' && load(), EVERY_MS);
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  });

  // Los rodillos giran la primera vez que el contador entra en pantalla.
  $effect(() => {
    if (!box || rolled) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          // Un fotograma en cero para que se vea girar.
          requestAnimationFrame(() => requestAnimationFrame(() => (rolled = true)));
          io.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    io.observe(box);
    return () => io.disconnect();
  });
</script>

{#if show && data}
  {@const total = data.total}
  {@const notes = total.notes ?? 0}
  {@const facts = [
    { icon: 'board', n: total.boards, label: t.statsBoards, fmt: nf },
    { icon: 'vote', n: total.votes, label: t.statsVotes, fmt: compact },
    { icon: 'people', n: total.people, label: t.statsPeople, fmt: compact }
  ].filter((f) => f.n)}
  <section class="proof" bind:this={box} aria-label={t.statsLive}>
    <!-- Post-its de fondo: el bloque se lee como un trozo de tablero. -->
    <span class="deco d1" aria-hidden="true"></span>
    <span class="deco d2" aria-hidden="true"></span>

    <p class="visually-hidden">{nf.format(notes)} {t.statsIdeas(notes)}</p>
    <span class="live" aria-hidden="true"><i></i>{t.statsLive}</span>

    <div class="odometer" aria-hidden="true">
      {#each parts as p, i (p.digit ? `d${p.pos}` : `s${i}`)}
        {#if p.digit}
          {@const pos = p.pos}
          <span
            class="tile"
            class:tape={pos === 0 || pos === digitCount - 1}
            style:--paper={`var(--paper-${PAPERS[pos % PAPERS.length]})`}
            style:--tilt={`${[-1.6, 1.2, -0.6, 1.8, -1.1, 0.7][pos % 6]}deg`}
            style:--lift={`${[0, -3, 2, -1, 3, -2][pos % 6]}px`}
            style:--delay={`${pos * 70}ms`}
          >
            <span class="window">
              <span class="strip" style:--d={rolled ? p.v : 0}>
                {#each Array(10) as _, n}<span>{n}</span>{/each}
              </span>
            </span>
          </span>
        {:else}
          <span class="sep"><i></i></span>
        {/if}
      {/each}
    </div>
    <p class="what" aria-hidden="true">
      {t.statsIdeas(notes)}
      <svg class="squiggle" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true"><path d="M2 8c30-6 60-6 98-2s70 3 98-3" /></svg>
    </p>

    {#if facts.length}
      <ul class="facts">
        {#each facts as f}
          <li>
            <span class="f-icon"><Icon name={f.icon} size={18} /></span>
            <span class="f-n">{f.fmt.format(f.n ?? 0)}</span>
            <span class="f-label">{f.label(f.n ?? 0)}</span>
          </li>
        {/each}
      </ul>
    {/if}

    {#if since >= MIN_SINCE}
      {#key since}
        <p class="since" aria-hidden="true">{t.statsSince(since, nf.format(since))}</p>
      {/key}
    {/if}
    <p class="note">{t.statsNote}</p>
  </section>
{/if}

<style>
  .proof {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    display: grid;
    justify-items: center;
    gap: 16px;
    padding: clamp(32px, 5vw, 56px) clamp(16px, 4vw, 48px) clamp(28px, 4vw, 44px);
    border: 1px solid var(--line);
    border-radius: 28px;
    background:
      radial-gradient(40rem 18rem at 50% 0%, color-mix(in srgb, var(--accent-soft) 80%, transparent), transparent 70%),
      radial-gradient(circle at 1px 1px, var(--canvas-dot) 1px, transparent 0) 0 0 / 20px 20px,
      var(--surface);
    text-align: center;
  }
  .deco {
    position: absolute;
    z-index: -1;
    width: 120px;
    aspect-ratio: 1;
    border-radius: 4px;
    opacity: 0.35;
    box-shadow: var(--note-shadow);
    display: none;
  }
  .d1 {
    top: 28px;
    left: 5%;
    background: var(--paper-mint);
    transform: rotate(-8deg);
  }
  .d2 {
    bottom: 36px;
    right: 6%;
    width: 96px;
    background: var(--paper-pink);
    transform: rotate(7deg);
  }
  @media (min-width: 1000px) {
    .deco {
      display: block;
    }
  }

  .live {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 5px 12px 5px 10px;
    border-radius: 999px;
    background: var(--raised);
    border: 1px solid var(--line);
    box-shadow: 0 1px 2px rgb(21 23 28 / 0.06);
    color: var(--ink);
    font-size: 13px;
    font-weight: 600;
  }
  .live i {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--accent);
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent) 60%, transparent);
    animation: pulse 2s var(--ease-out) infinite;
  }
  @keyframes pulse {
    to {
      box-shadow: 0 0 0 8px transparent;
    }
  }

  /* Cada cifra es un post-it con un rodillo de 0 a 9 dentro. */
  .odometer {
    --h: 1.16em;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.1em;
    margin-top: 6px;
    padding: 0.12em 0;
    font-family: var(--font-note);
    font-variation-settings: 'CASL' 1;
    font-size: clamp(34px, 9.2vw, 92px);
    font-weight: 750;
    line-height: 1;
    color: var(--note-ink);
    max-width: 100%;
  }
  .tile {
    position: relative;
    display: block;
    width: 0.9em;
    height: var(--h);
    border-radius: 0.07em 0.07em 0.1em 0.06em;
    /* Luz arriba y una sombra suave abajo: papel, no plástico. */
    background:
      linear-gradient(175deg, rgb(255 255 255 / 0.38), transparent 38%),
      linear-gradient(0deg, rgb(0 0 0 / 0.05), transparent 30%),
      var(--paper);
    box-shadow:
      0 1px 1px rgb(24 34 45 / 0.12),
      0 0.12em 0.22em -0.08em rgb(24 34 45 / 0.35);
    transform: translateY(var(--lift)) rotate(var(--tilt));
    transition: transform var(--t-300) var(--ease-out);
  }
  .odometer:hover .tile {
    transform: translateY(0) rotate(0deg);
  }
  /* Cinta adhesiva en el primer y el último post-it. */
  .tile.tape::before {
    content: '';
    position: absolute;
    top: -0.1em;
    left: 50%;
    z-index: 1;
    width: 0.6em;
    height: 0.2em;
    background: rgb(255 255 255 / 0.55);
    border-inline: 1px dashed rgb(24 34 45 / 0.08);
    box-shadow: 0 1px 2px rgb(24 34 45 / 0.1);
    transform: translateX(-50%) rotate(calc(var(--tilt) * -3));
  }
  .window {
    display: block;
    height: 100%;
    overflow: hidden;
    border-radius: inherit;
    /* Las cifras entran y salen difuminadas, como un rodillo de verdad. */
    mask-image: linear-gradient(transparent, #000 16%, #000 84%, transparent);
  }
  .strip {
    display: grid;
    transform: translateY(calc(var(--d) * -10%));
    transition: transform 1500ms cubic-bezier(0.2, 0.9, 0.25, 1.06) var(--delay);
  }
  .strip span {
    display: grid;
    place-items: center;
    height: var(--h);
    font-variant-numeric: tabular-nums;
  }
  .sep {
    align-self: flex-end;
    display: grid;
    place-items: center;
    width: 0.16em;
    height: 0.3em;
  }
  .sep i {
    width: 0.09em;
    height: 0.09em;
    border-radius: 50%;
    background: var(--ink-soft);
  }

  .what {
    position: relative;
    margin: 6px 0 4px;
    padding-bottom: 6px;
    font-size: clamp(19px, 2.3vw, 26px);
    font-weight: 650;
    letter-spacing: -0.025em;
    color: var(--ink);
  }
  .squiggle {
    position: absolute;
    left: 8%;
    right: 8%;
    bottom: -6px;
    width: 84%;
    height: 10px;
    fill: none;
    stroke: var(--accent);
    stroke-width: 3;
    stroke-linecap: round;
    opacity: 0.75;
  }

  /* Datos secundarios: tira con icono, número y etiqueta. */
  .facts {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 1fr);
    width: min(100%, 620px);
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
    border: 1px solid var(--line);
    border-radius: 16px;
    background: var(--raised);
    box-shadow: 0 1px 2px rgb(21 23 28 / 0.05), 0 12px 28px -20px rgb(21 23 28 / 0.35);
  }
  .facts li {
    display: grid;
    justify-items: center;
    gap: 2px;
    padding: 14px 8px;
  }
  .facts li + li {
    border-inline-start: 1px solid var(--line);
  }
  .f-icon {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    margin-bottom: 4px;
    border-radius: 9px;
    background: var(--accent-soft);
    color: var(--accent-text);
  }
  .f-n {
    font-size: clamp(18px, 2.2vw, 24px);
    font-weight: 700;
    letter-spacing: -0.03em;
    color: var(--ink);
    font-variant-numeric: tabular-nums;
  }
  .f-label {
    font-size: 13px;
    color: var(--ink-soft);
  }

  /* Un post-it pequeño que llega pegándose cuando suben las ideas mientras miras. */
  .since {
    position: relative;
    margin: 6px 0 0;
    padding: 10px 16px 9px;
    background:
      linear-gradient(175deg, rgb(255 255 255 / 0.35), transparent 40%),
      var(--paper-yellow);
    color: var(--note-ink);
    font-family: var(--font-note);
    font-variation-settings: 'CASL' 1;
    font-size: 15px;
    border-radius: 3px;
    box-shadow: var(--note-shadow);
    transform: rotate(-1.5deg);
    max-width: 30ch;
    text-wrap: balance;
    animation: stick 600ms var(--ease-out);
  }
  .since::before {
    content: '';
    position: absolute;
    top: -7px;
    left: 50%;
    width: 44px;
    height: 14px;
    background: rgb(255 255 255 / 0.55);
    box-shadow: 0 1px 2px rgb(24 34 45 / 0.1);
    transform: translateX(-50%) rotate(3deg);
  }
  @keyframes stick {
    from {
      opacity: 0;
      transform: translateY(-16px) rotate(-7deg) scale(1.1);
    }
  }
  .note {
    margin: 2px 0 0;
    color: var(--ink-soft);
    font-size: 13px;
  }
  @media (max-width: 480px) {
    .facts li {
      padding: 12px 4px;
    }
    .f-label {
      font-size: 12px;
    }
  }
  @media (prefers-color-scheme: dark) {
    .deco {
      opacity: 0.14;
    }
    .tile.tape::before,
    .since::before {
      background: rgb(255 255 255 / 0.28);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .strip,
    .tile {
      transition: none;
    }
    .live i,
    .since {
      animation: none;
    }
  }
</style>
