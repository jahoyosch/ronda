<script lang="ts">
  // Contador de la portada, dentro del hero: cuántas ideas, tableros y personas lleva Ronda.
  // Cifras reales de /api/stats; se actualiza cada minuto mientras la página está a la vista.
  import { onMount } from 'svelte';
  import { i18n } from '../lib/i18n.svelte';

  // El servidor manda null en lo que aún no llega a 1.000, así las cifras pequeñas no se ven ni en la API.
  type Counts = { boards: number | null; notes: number | null; votes: number | null; people: number | null };
  type Snapshot = { total: Counts; at: number };

  // "+N desde que llegaste" solo si N demuestra movimiento de verdad.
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
  {@const sub = [
    total.boards ? `${nf.format(total.boards)} ${t.statsBoards(total.boards)}` : '',
    total.people ? `${compact.format(total.people)} ${t.statsPeople(total.people)}` : ''
  ].filter(Boolean)}
  <div class="proof" bind:this={box} title={t.statsNote}>
    <div class="odometer" aria-hidden="true">
      {#each parts as p, i (p.digit ? `d${p.pos}` : `s${i}`)}
        {#if p.digit}
          {@const pos = p.pos}
          <span
            class="tile"
            style:--paper={`var(--paper-${PAPERS[pos % PAPERS.length]})`}
            style:--tilt={`${[-2, 1.5, -0.8, 2, -1.4, 0.9][pos % 6]}deg`}
            style:--lift={`${[0, -1.5, 1, -0.5, 1.5, -1][pos % 6]}px`}
            style:--delay={`${(digitCount - pos) * 60}ms`}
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
    <div class="txt">
      <p class="what"><span class="visually-hidden">{nf.format(notes)} </span>{t.statsIdeas(notes)}<span class="live" aria-hidden="true"></span></p>
      {#if sub.length || since >= MIN_SINCE}
        <p class="sub">
          {sub.join(' · ')}
          {#if since >= MIN_SINCE}
            {#key since}<span class="since" aria-hidden="true">{t.statsSince(since, nf.format(since))}</span>{/key}
          {/if}
        </p>
      {/if}
    </div>
  </div>
{/if}

<style>
  /* Fila discreta bajo las ventajas del hero: prueba social sin robar foco al titular. */
  .proof {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 18px;
    margin-top: 28px;
    padding-top: 24px;
    border-top: 1px solid var(--line);
    animation: appear 500ms var(--ease-out);
  }
  @keyframes appear {
    from {
      opacity: 0;
      transform: translateY(6px);
    }
  }

  /* Cada cifra es un post-it con un rodillo de 0 a 9 dentro, como las notas de al lado. */
  .odometer {
    --h: 1.2em;
    display: flex;
    align-items: center;
    gap: 0.12em;
    font-family: var(--font-note);
    font-variation-settings: 'CASL' 1;
    font-size: clamp(26px, 2.5vw, 34px);
    font-weight: 750;
    line-height: 1;
    color: var(--note-ink);
  }
  .tile {
    display: block;
    width: 0.95em;
    height: var(--h);
    border-radius: 0.12em;
    background: linear-gradient(175deg, rgb(255 255 255 / 0.4), transparent 45%), var(--paper);
    box-shadow:
      0 1px 1px rgb(24 34 45 / 0.12),
      0 0.14em 0.3em -0.1em rgb(24 34 45 / 0.4);
    transform: translateY(var(--lift)) rotate(var(--tilt));
    transition: transform var(--t-300) var(--ease-out);
  }
  .proof:hover .tile {
    transform: none;
  }
  .window {
    display: block;
    height: 100%;
    overflow: hidden;
    border-radius: inherit;
    mask-image: linear-gradient(transparent, #000 18%, #000 82%, transparent);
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
    width: 0.12em;
    height: 0.3em;
  }
  .sep i {
    width: 0.12em;
    height: 0.12em;
    border-radius: 50%;
    background: var(--ink-soft);
  }

  .txt {
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  .what {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    color: var(--ink);
  }
  /* Punto "en directo": late despacio, sin texto que compita. */
  .live {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--accent);
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent) 60%, transparent);
    animation: pulse 2.2s var(--ease-out) infinite;
  }
  @keyframes pulse {
    to {
      box-shadow: 0 0 0 7px transparent;
    }
  }
  .sub {
    margin: 0;
    font-size: 14px;
    color: var(--ink-soft);
    font-variant-numeric: tabular-nums;
  }
  .since {
    display: inline-block;
    margin-inline-start: 6px;
    padding: 1px 8px;
    border-radius: 3px;
    background: var(--paper-yellow);
    color: var(--note-ink);
    font-size: 13px;
    font-weight: 600;
    transform: rotate(-2deg);
    box-shadow: var(--note-shadow);
    animation: stick 500ms var(--ease-out);
  }
  @keyframes stick {
    from {
      opacity: 0;
      transform: translateY(-8px) rotate(-8deg) scale(1.1);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .proof,
    .live,
    .since {
      animation: none;
    }
    .strip,
    .tile {
      transition: none;
    }
  }
</style>
