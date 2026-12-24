<script lang="ts">
  import type { Snippet } from 'svelte';

  // mdsvex replaces each markdown table with this (mdsvex/components.ts). A wide table scrolls inside its own box,
  // which takes the keyboard focus so it can be scrolled without a mouse (axe scrollable-region-focusable at 390px).
  let { children }: { children: Snippet } = $props();
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="my-5 overflow-x-auto focus-visible:-outline-offset-2" tabindex="0">
  <table>{@render children()}</table>
</div>
