<script lang="ts">
  import { DataGrid, localStorageAdapter } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { groupedPersonColumns } from './columns';
  import { fetchAllPeople, fetchPeople, getFilterOptions } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const storage = localStorageAdapter('docs');

  // Server data: 100k rows from a paged "server" with infinite scroll. Sorting, filtering,
  // set-filter options and "export all" go to the server; the grid loads pages as you scroll.

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  aria-label="Employees"
  columns={groupedPersonColumns}
  fetchPage={fetchPeople}
  fetchAllForExport={fetchAllPeople}
  {getFilterOptions}
  getRowId={(r) => r.id}
  height={560}
  selectionMode="multiple"
  checkboxSelection
  cellSelection
  floatingFilters
  {storage}
  storageKey="kitchen-sink-server"
  initialConfig={{ columnPinning: { left: ['name'], right: [] } }}
  colorMode={colorMode.current}
/>
