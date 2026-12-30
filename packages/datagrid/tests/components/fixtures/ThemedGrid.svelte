<!-- One grid inside a DataGridThemeProvider (ThemeProvider.test.ts, ProviderDensity.test.ts, ssr/theming.test.ts). -->
<script lang="ts">
  import { DataGrid, DataGridThemeProvider, type ColorMode, type DataGridProps, type DataGridRef, type Density } from '../../../src';
  import type { ThemeInput } from '@gridwise/core';
  import { flatColumns, makePeople, type Person } from '../../fixtures';

  let {
    theme,
    colorMode,
    density,
    grid = {},
    onGrid,
  }: { theme?: ThemeInput; colorMode?: ColorMode; density?: Density; grid?: Partial<DataGridProps<Person>>; onGrid?: (api: DataGridRef<Person>) => void } = $props();

  let api = $state<DataGridRef<Person>>();
  $effect(() => {
    if (api) onGrid?.(api);
  });
</script>

<DataGridThemeProvider {theme} {colorMode} {density}>
  <DataGrid bind:this={api} columns={flatColumns} data={makePeople(3)} getRowId={(r) => r.id} {...grid} />
</DataGridThemeProvider>
