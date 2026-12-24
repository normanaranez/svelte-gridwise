<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { fetchPeople, getFilterOptions } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  With `fetchPage`, filtering and sorting are manual: the grid sends them to the
  server. Set filters load their options from the server too.
-->
<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  columns={personColumns}
  fetchPage={fetchPeople}
  {getFilterOptions}
  getRowId={(r) => r.id}
  height={460}
  floatingFilters
  colorMode={colorMode.current}
/>
