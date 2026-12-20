<script lang="ts">
  // Contador de la portada: cuántas ideas, tableros, votos y personas lleva Ronda.
  // Cifras reales de /api/stats; se actualiza cada minuto mientras la página está a la vista.
  import { onMount } from 'svelte';
  import { i18n } from '../lib/i18n.svelte';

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
  <section class="proof" bind:this={box} aria-label={t.statsLive}>
    <p class="visually-hidden">{nf.format(notes)} {t.statsIdeas(notes)}</p>

    <div class="main" aria-hidden="true">
      <span class="live"><i></i>{t.statsLive}</span>
      <div class="odometer">
        {#each parts as p, i (p.digit ? `d${p.pos}` : `s${i}`)}
          {#if p.digit}
            {@const pos = p.pos}
            <span
              class="tile"
              style:--paper={`var(--paper-${PAPERS[pos % PAPERS.length]})`}
              style:--tilt={`${pos % 2 ? 1.6 : -1.4}deg`}
              style:--delay={`${pos * 70}ms`}
            >
              <span class="strip" style:--d={rolled ? p.v : 0}>
                {#each Array(10) as _, n}<span>{n}</span>{/each}
              </span>
            </span>
          {:else}
            <span class="sep">{p.v}</span>
          {/if}
        {/each}
      </div>
      <p class="what">{t.statsIdeas(notes)}</p>
    </div>

    {#if total.boards || total.votes || total.people}
      <ul class="facts">
        {#if total.boards}<li>{t.statsBoards(total.boards, nf.format(total.boards))}</li>{/if}
        {#if total.votes}<li>{t.statsVotes(total.votes, compact.format(total.votes))}</li>{/if}
        {#if total.people}<li>{t.statsPeople(total.people, compact.format(total.people))}</li>{/if}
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
    display: grid;
    justify-items: center;
    gap: 18px;
    padding: clamp(28px, 5vw, 56px) clamp(12px, 3vw, 32px);
    border: 1px solid var(--line);
    border-radius: 24px;
    background:
      radial-gradient(circle at 1px 1px, var(--canvas-dot) 1px, transparent 0) 0 0 / 18px 18px,
      var(--surface);
    text-align: center;
  }
  .main {
    display: grid;
    justify-items: center;
    gap: 14px;
  }
  .live {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 4px 12px;
    border-radius: 999px;
    background: var(--raised);
    border: 1px solid var(--line);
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
    --h: 1.12em;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: nowrap;
    gap: 0.08em;
    font-family: var(--font-note);
    font-variation-settings: 'CASL' 1;
    font-size: clamp(30px, 8.4vw, 84px);
    font-weight: 700;
    line-height: 1;
    color: var(--note-ink);
    max-width: 100%;
  }
  .tile {
    display: block;
    width: 0.86em;
    height: var(--h);
    overflow: hidden;
    border-radius: 0.08em;
    background: var(--paper);
    box-shadow: var(--note-shadow);
    transform: rotate(var(--tilt));
  }
  .strip {
    display: grid;
    transform: translateY(calc(var(--d) * -10%));
    transition: transform 1400ms var(--ease-out) var(--delay);
  }
  .strip span {
    display: grid;
    place-items: center;
    height: var(--h);
    font-variant-numeric: tabular-nums;
  }
  .sep {
    width: 0.22em;
    color: var(--ink-soft);
    font-size: 0.6em;
    align-self: flex-end;
  }
  .what {
    margin: 4px 0 0;
    font-size: clamp(18px, 2.2vw, 24px);
    font-weight: 600;
    letter-spacing: -0.02em;
    color: var(--ink);
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .facts li {
    padding: 6px 14px;
    border-radius: 999px;
    background: var(--raised);
    border: 1px solid var(--line);
    color: var(--ink-soft);
    font-size: 14px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  /* Un post-it pequeño que llega pegándose cuando suben las ideas mientras miras. */
  .since {
    margin: 0;
    padding: 8px 14px;
    background: var(--paper-yellow);
    color: var(--note-ink);
    font-family: var(--font-note);
    font-variation-settings: 'CASL' 1;
    font-size: 15px;
    border-radius: 3px;
    box-shadow: var(--note-shadow);
    transform: rotate(-1.5deg);
    animation: stick 500ms var(--ease-out);
  }
  @keyframes stick {
    from {
      opacity: 0;
      transform: translateY(-14px) rotate(-6deg) scale(1.08);
    }
  }
  .note {
    margin: 0;
    color: var(--ink-soft);
    font-size: 13px;
  }
  @media (prefers-reduced-motion: reduce) {
    .strip {
      transition: none;
    }
    .live i,
    .since {
      animation: none;
    }
  }
</style>
