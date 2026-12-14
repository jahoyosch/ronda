<script lang="ts">
  import { router } from './lib/router.svelte';
  import { legalPage } from './lib/legal';
  import Home from './components/Home.svelte';
  import Board from './components/Board.svelte';
  import Legal from './components/Legal.svelte';

  const boardId = $derived(router.path.match(/^\/b\/([A-Za-z0-9_-]{8,32})\/?$/)?.[1] ?? null);
  const legal = $derived(legalPage(router.path));
</script>

{#if boardId}
  {#key boardId}
    <Board id={boardId} />
  {/key}
{:else if legal}
  <Legal page={legal} />
{:else}
  <Home />
{/if}
