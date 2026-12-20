<script lang="ts">
  // Iconos de trazo, siempre decorativos: el texto o aria-label del botón dice qué hacen.
  let { name, size = 16 }: { name: string; size?: number } = $props();
  const paths: Record<string, string> = {
    plus: 'M8 2v12M2 8h12',
    check: 'M2.5 8.5l3.5 3.5 7.5-8',
    vote: 'M8 13V3M3.5 7.5 8 3l4.5 4.5',
    more: '',
    timer: 'M8 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8 6v3l2 1.5M6 1.5h4',
    share: 'M5.5 9.5l5 3M10.5 3.5l-5 3M12 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM4 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 15a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    eye: 'M1.5 8S4 3 8 3s6.5 5 6.5 5S12 13 8 13 1.5 8 1.5 8zM8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    eyeOff: 'M1.5 8S4 3 8 3s6.5 5 6.5 5S12 13 8 13 1.5 8 1.5 8zM2 2l12 12',
    close: 'M3 3l10 10M13 3L3 13',
    sliders: 'M2 4h7M12 4h2M2 12h2M7 12h7M10.5 2v4M5.5 10v4',
    search: 'M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10zM14 14l-3.5-3.5',
    lock: 'M4 7V5a4 4 0 0 1 8 0v2M3 7h10v7H3z',
    left: 'M10 3L5 8l5 5',
    right: 'M6 3l5 5-5 5',
    trash: 'M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4',
    copy: 'M5 5V2.5h8.5V11H11M2.5 5H11v8.5H2.5z',
    arrowUpRight: 'M4.5 11.5l7-7M5.5 4.5h6v6',
    arrowDown: 'M8 2.5v11M3.5 9 8 13.5 12.5 9',
    download: 'M8 2v8M4.5 6.5 8 10l3.5-3.5M2.5 13.5h11',
    board: 'M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z',
    people: 'M6 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM1.5 13.5c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4M11 3a2.2 2.2 0 0 1 0 4.3M12.5 9.7c1.3.5 2 1.8 2 3.8',
    offline: 'M1 5.5a10 10 0 0 1 14 0M3.5 8.2a6.5 6.5 0 0 1 9 0M6 10.8a3 3 0 0 1 4 0M2 2l12 12'
  };
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 16 16"
  fill={name === 'more' ? 'currentColor' : 'none'}
  stroke={name === 'more' ? 'none' : 'currentColor'}
  stroke-width="1.6"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
  focusable="false"
>
  {#if name === 'more'}
    <circle cx="3" cy="8" r="1.5" /><circle cx="8" cy="8" r="1.5" /><circle cx="13" cy="8" r="1.5" />
  {:else}
    <path d={paths[name]} />
  {/if}
</svg>
