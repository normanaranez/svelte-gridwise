<script lang="ts">
  import { DataGrid, themes, type ThemeOverrides } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(300);

  // Start from a preset and override a few tokens. Tokens are plain CSS values,
  // so they can point at your own CSS variables.
  const brand: ThemeOverrides = {
    base: themes.default,
    name: 'brand',
    light: { accent: '#7c3aed', headerBg: '#f5f3ff', rowSelected: '#ede9fe', rangeBg: 'rgb(124 58 237 / 0.12)', radius: '12px' },
    dark: { accent: '#a78bfa', headerBg: '#1e1b2e' },
    density: { standard: { rowHeight: 40 } },
  };

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  columns={personColumns}
  {data}
  getRowId={(r) => r.id}
  height={420}
  theme={brand}
  selectionMode="multiple"
  checkboxSelection
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  colorMode={colorMode.current}
/>
