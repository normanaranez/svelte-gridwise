<script lang="ts">
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<kbd class="rounded-md border border-b-2 border-line bg-surface px-1.5 py-0.5 font-mono text-xs text-heading">{@render children()}</kbd>
