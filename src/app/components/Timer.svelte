<script lang="ts">
  import { i18n } from '../lib/i18n.svelte';
  import Icon from './Icon.svelte';

  let {
    endsAt,
    skew,
    compact = false,
    onAnnounce
  }: { endsAt: number; skew: number; compact?: boolean; onAnnounce: (text: string) => void } = $props();

  const t = $derived(i18n.t);
  let now = $state(Date.now());
  let lastMinuteSaid = false;
  let endSaid = false;

  $effect(() => {
    const id = setInterval(() => (now = Date.now()), 250);
    return () => clearInterval(id);
  });

  // Reinicia los avisos cuando cambia el temporizador.
  $effect(() => {
    void endsAt;
    lastMinuteSaid = false;
    endSaid = false;
  });

  const left = $derived(Math.max(0, Math.ceil((endsAt - (now + skew)) / 1000)));
  const mm = $derived(Math.floor(left / 60));
  const ss = $derived(left % 60);
  const text = $derived(`${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`);

  // Solo se anuncian el último minuto y el final, para no saturar el lector de pantalla.
  $effect(() => {
    if (left <= 60 && left > 55 && !lastMinuteSaid) {
      lastMinuteSaid = true;
      onAnnounce(t.timerLastMinute);
    }
    if (left === 0 && !endSaid) {
      endSaid = true;
      onAnnounce(t.timerEnded);
    }
  });
</script>

<div class="timer" class:done={left === 0} role="timer" aria-label={t.timerAria(mm, ss)}>
  <Icon name="timer" />
  {#if !compact}<span class="label">{t.timerLabel}</span>{/if}
  <span class="tabular value" aria-hidden="true">{text}</span>
</div>

<style>
  .timer {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    border: 1px solid var(--line);
    border-radius: var(--r-control);
    background: var(--raised);
    color: var(--ink-soft);
    white-space: nowrap;
  }
  .value {
    color: var(--ink);
    font-weight: 600;
  }
  .done {
    border-color: var(--danger);
  }
  .done .value {
    color: var(--danger);
  }
  .label {
    display: none;
  }
  @media (min-width: 1440px) {
    .label {
      display: inline;
    }
  }
</style>
