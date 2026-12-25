<!-- A provider whose props change from inside the app, as a theme picker does (ThemeProvider.test.ts). Buttons, not
     rerender: Testing Library's rerender can re-run effects and hide a non-reactive context (CLAUDE.md). -->
<script lang="ts">
  import { DataGrid, DataGridThemeProvider, materialTheme, type ColorMode } from '../../../src';
  import type { ThemeInput } from '../../../src/theme/tokens';
  import { flatColumns, makePeople } from '../../fixtures';

  let colorMode = $state<ColorMode>('light');
  let theme = $state<ThemeInput | undefined>(undefined);
  const data = makePeople(2);
</script>

<button onclick={() => (colorMode = colorMode === 'light' ? 'dark' : 'light')}>Toggle mode</button>
<button onclick={() => (theme = materialTheme)}>Material</button>
<button onclick={() => (theme = undefined)}>No theme</button>
<DataGridThemeProvider {theme} {colorMode}>
  <DataGrid columns={flatColumns} {data} getRowId={(r) => r.id} />
</DataGridThemeProvider>
