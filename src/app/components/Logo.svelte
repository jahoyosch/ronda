<script lang="ts">
  let { size = 28 }: { size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" focusable="false">
  <circle cx="14" cy="5" r="3" fill="var(--accent)" />
  <circle cx="22.5" cy="11" r="3" fill="currentColor" />
  <circle cx="19.5" cy="21" r="3" fill="currentColor" />
  <circle cx="8.5" cy="21" r="3" fill="currentColor" />
  <circle cx="5.5" cy="11" r="3" fill="currentColor" />
</svg>
