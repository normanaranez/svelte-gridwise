<!--
  A live grid outside an <Example> card (the overview's demos; React's ExampleFrame): it gives the grids inside the
  site's colour mode (`exampleColorMode()`) and, like the example card, hides them on a dark page until that mode is
  known, instead of showing the light prerender (app.css).
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { provideExampleColorMode } from './exampleColorMode';
  import { theme } from './theme.svelte.ts';

  let { children }: { children: Snippet } = $props();

  provideExampleColorMode({
    get current() {
      return theme.mode;
    },
  });
</script>

<div data-example-demo data-theme-ready={theme.started || undefined}>{@render children()}</div>
