<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { fetchAllPeople, fetchPeople } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  With infinite loading only some rows are in memory. "All rows" calls
  `fetchAllForExport`, shows progress and can be cancelled.
-->
<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  columns={personColumns}
  fetchPage={fetchPeople}
  fetchAllForExport={fetchAllPeople}
  getRowId={(r) => r.id}
  height={420}
  colorMode={colorMode.current}
/>
