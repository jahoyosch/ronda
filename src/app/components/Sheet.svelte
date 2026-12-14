<script lang="ts">
  // Hoja modal: abajo en el móvil, panel lateral o centrado en escritorio.
  // Usa <dialog> nativo: atrapa el foco, cierra con Escape y devuelve el foco al botón que la abrió.
  import type { Snippet } from 'svelte';
  import { i18n } from '../lib/i18n.svelte';
  import Icon from './Icon.svelte';

  let {
    open = $bindable(false),
    title,
    side = false,
    dismissible = true,
    returnFocus,
    children
  }: {
    open: boolean;
    title: string;
    side?: boolean;
    dismissible?: boolean;
    /** Dónde dejar el foco al cerrar si la hoja se abrió sola (sin un botón que la abriera). */
    returnFocus?: () => HTMLElement | null | undefined;
    children: Snippet;
  } = $props();

  let dialog: HTMLDialogElement;
  let opener: Element | null = null;
  const id = `sheet-${Math.random().toString(36).slice(2, 8)}`;

  $effect(() => {
    if (open && !dialog.open) {
      opener = document.activeElement;
      dialog.showModal();
      dialog.querySelector('.body')?.scrollTo(0, 0);
    } else if (!open && dialog.open) {
      dialog.close();
    }
  });

  function onClose() {
    open = false;
    const target =
      opener instanceof HTMLElement && opener.isConnected && opener !== document.body ? opener : returnFocus?.();
    if (target) {
      if (!target.matches('a, button, input, textarea, select, [tabindex]')) target.tabIndex = -1;
      setTimeout(() => target.focus(), 0);
    }
  }

  function onCancel(e: Event) {
    if (!dismissible) e.preventDefault();
  }

  function onClick(e: MouseEvent) {
    // Pulsar fuera del panel lo cierra.
    if (dismissible && e.target === dialog) open = false;
  }
</script>

<dialog
  bind:this={dialog}
  class="sheet"
  class:side
  aria-labelledby={id}
  onclose={onClose}
  oncancel={onCancel}
  onclick={onClick}
>
  <div class="panel">
    <header>
      <h2 {id}>{title}</h2>
      {#if dismissible}
        <button type="button" class="btn btn-ghost btn-icon" aria-label={i18n.t.close} onclick={() => (open = false)}>
          <Icon name="close" />
        </button>
      {/if}
    </header>
    <div class="body">
      {#if open}{@render children()}{/if}
    </div>
  </div>
</dialog>

<style>
  .sheet {
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--ink);
    max-width: none;
    max-height: none;
    width: 100%;
    height: 100%;
    margin: 0;
    overflow: hidden;
  }
  .sheet[open] {
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }
  .sheet::backdrop {
    background: rgb(12 18 24 / 0.6);
  }
  .panel {
    width: 100%;
    max-height: 90dvh;
    display: flex;
    flex-direction: column;
    background: var(--surface);
    border-radius: var(--r-panel) var(--r-panel) 0 0;
    border: 1px solid var(--line);
    padding-bottom: env(safe-area-inset-bottom);
    animation: up var(--t-200) var(--ease-out);
  }
  header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 12px 4px 20px;
  }
  h2 {
    flex: 1;
    margin: 0;
    font-size: 20px;
    font-weight: 600;
  }
  .body {
    overflow-y: auto;
    padding: 8px 20px 24px;
  }
  @media (min-width: 640px) {
    .sheet[open] {
      align-items: center;
    }
    .panel {
      width: min(520px, calc(100% - 32px));
      border-radius: var(--r-panel);
      animation-name: fade;
    }
    .side[open] {
      justify-content: flex-end;
      align-items: stretch;
    }
    .side .panel {
      width: min(420px, 100%);
      max-height: none;
      height: 100%;
      border-radius: var(--r-panel) 0 0 var(--r-panel);
      animation-name: from-side;
    }
  }
  @keyframes up {
    from {
      transform: translateY(24px);
      opacity: 0;
    }
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  @keyframes from-side {
    from {
      transform: translateX(24px);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .panel {
      animation-name: fade !important;
    }
  }
</style>
