<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(300);

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!-- Rebind or disable any shortcut. Press ? inside the grid to see the list. -->
<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  columns={personColumns}
  {data}
  getRowId={(r) => r.id}
  height={420}
  cellSelection
  hotkeys={{ bindings: { toggleSidebar: 'Mod+Shift+S', export: null } }}
  colorMode={colorMode.current}
/>
