<!--
  @component
  Applies a theme to every `DataGrid` below it. A grid's own `theme` prop wins (React's `DataGridThemeProvider`).
  The context passes getters, so grids follow the provider's props as they change (D6). The nearest provider wins and
  replaces any outer one, as a React context does.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { setThemeContext, type ThemeContextValue } from './ThemeProvider';

  let { theme, colorMode, density, children }: ThemeContextValue & { children: Snippet } = $props();

  // React leaves out empty values (`if (theme) value.theme = theme`); `|| undefined` reads the same through `??`.
  setThemeContext({
    get theme() {
      return theme || undefined;
    },
    get colorMode() {
      return colorMode || undefined;
    },
    get density() {
      return density || undefined;
    },
  });
</script>

{@render children()}
