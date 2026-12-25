<!-- One grid inside a DataGridThemeProvider (ThemeProvider.test.ts, ssr/theming.test.ts). -->
<script lang="ts">
  import { DataGrid, DataGridThemeProvider, type ColorMode, type DataGridProps, type Density } from '../../../src';
  import type { ThemeInput } from '../../../src/theme/tokens';
  import { flatColumns, makePeople, type Person } from '../../fixtures';

  let {
    theme,
    colorMode,
    density,
    grid = {},
  }: { theme?: ThemeInput; colorMode?: ColorMode; density?: Density; grid?: Partial<DataGridProps<Person>> } = $props();
</script>

<DataGridThemeProvider {theme} {colorMode} {density}>
  <DataGrid columns={flatColumns} data={makePeople(3)} getRowId={(r) => r.id} {...grid} />
</DataGridThemeProvider>
