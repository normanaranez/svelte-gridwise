<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { fetchPeople } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  `fetchPage` receives the cursor, page size, sorting, filters and an AbortSignal.
  Sorting and filtering are sent to the "server"; the grid refetches from page 1.
-->
<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  columns={personColumns}
  fetchPage={fetchPeople}
  pageSize={100}
  loadMoreThreshold={20}
  getRowId={(r) => r.id}
  height={460}
  colorMode={colorMode.current}
/>
