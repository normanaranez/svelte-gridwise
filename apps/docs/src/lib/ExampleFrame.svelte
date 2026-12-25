<!--
  React's ExampleFrame: every grid inside gets the site's settings through DataGridThemeProvider (the grid theme preset
  picked in ExampleSettings and the light/dark mode) and a `dir` wrapper (the RTL toggle). A grid's own `theme` or
  `colorMode` prop wins over the provider's, so the overview's styled demos keep their themes.

  Examples are prerendered with the defaults (GridWise, light). Until the site's settings have started, the frame is
  marked not ready, and app.css hides it on a dark page or one with a stored preset instead of flashing the defaults.
-->
<script lang="ts">
  import { DataGridThemeProvider } from '@gridwise/svelte';
  import type { Snippet } from 'svelte';
  import { exampleSettings } from './exampleSettings.svelte.ts';
  import { gridThemeFor } from './gridTheme.ts';
  import { theme } from './theme.svelte.ts';

  let { children }: { children: Snippet } = $props();

  const ready = $derived(theme.started && exampleSettings.started);
</script>

<DataGridThemeProvider theme={gridThemeFor(exampleSettings.themeName)} colorMode={theme.mode}>
  <div dir={exampleSettings.dir} data-example-demo data-theme-ready={ready || undefined}>{@render children()}</div>
</DataGridThemeProvider>
