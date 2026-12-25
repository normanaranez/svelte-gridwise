<!-- An outer and an inner provider, a grid under each (ThemeProvider.test.ts). -->
<script lang="ts">
  import { DataGrid, DataGridThemeProvider, materialTheme, type ColorMode } from '../../../src';
  import { flatColumns, makePeople } from '../../fixtures';

  let { inner }: { inner: { colorMode?: ColorMode } } = $props();
  const data = makePeople(2);
</script>

<DataGridThemeProvider theme={materialTheme} colorMode="dark">
  <div data-testid="outer"><DataGrid columns={flatColumns} {data} getRowId={(r) => r.id} /></div>
  <DataGridThemeProvider colorMode={inner.colorMode}>
    <div data-testid="inner"><DataGrid columns={flatColumns} {data} getRowId={(r) => r.id} /></div>
  </DataGridThemeProvider>
</DataGridThemeProvider>
