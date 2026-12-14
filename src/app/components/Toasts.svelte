<script lang="ts">
  import { toasts } from '../lib/toasts.svelte';
</script>

<!-- Región viva educada: el lector de pantalla lee cada aviso sin interrumpir. -->
<div class="toasts no-print" role="status" aria-live="polite">
  {#each toasts.items as t (t.id)}
    <div class="toast" class:error={t.tone === 'error'}>
      <span>{t.text}</span>
      {#if t.action}
        <button
          type="button"
          class="btn"
          onclick={() => {
            t.action!.run();
            toasts.dismiss(t.id);
          }}>{t.action.label}</button
        >
      {/if}
    </div>
  {/each}
</div>

<style>
  .toasts {
    position: fixed;
    inset-inline: 0;
    bottom: calc(16px + env(safe-area-inset-bottom));
    z-index: 50;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    pointer-events: none;
    padding: 0 16px;
  }
  .toast {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 12px;
    max-width: 520px;
    padding: 8px 8px 8px 16px;
    min-height: 52px;
    border-radius: var(--r-control);
    background: var(--ink);
    color: var(--canvas);
    animation: in var(--t-150) var(--ease-out);
  }
  .toast.error {
    background: var(--danger);
    color: #fff;
  }
  .toast .btn {
    background: transparent;
    color: inherit;
    border-color: currentColor;
  }
  @keyframes in {
    from {
      opacity: 0;
    }
  }
  :global(body.has-composer) .toasts {
    bottom: calc(150px + env(safe-area-inset-bottom));
  }
  @media (min-width: 640px) {
    :global(body.has-composer) .toasts {
      bottom: calc(16px + env(safe-area-inset-bottom));
    }
  }
</style>
