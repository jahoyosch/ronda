<script lang="ts">
  import { router } from './lib/router.svelte';
  import Home from './components/Home.svelte';
  import Board from './components/Board.svelte';

  const boardId = $derived(router.path.match(/^\/b\/([A-Za-z0-9_-]{8,32})\/?$/)?.[1] ?? null);
</script>

{#if boardId}
  {#key boardId}
    <Board id={boardId} />
  {/key}
{:else}
  <Home />
{/if}
