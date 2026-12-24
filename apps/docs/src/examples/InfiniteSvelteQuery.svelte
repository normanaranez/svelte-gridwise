<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { createGridInfiniteQuery } from '@gridwise/svelte/svelte-query';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { fetchPeople } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  // With Svelte Query the pages live in the query cache: leave the page and come
  // back, and the rows are still there. The site's root layout provides the QueryClient.
  const query = createGridInfiniteQuery({
    queryKey: ['people'],
    fetchPage: fetchPeople,
    pageSize: 100,
    staleTime: 60_000,
  });

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  columns={personColumns}
  dataSource={query.dataSource}
  {...query.gridProps}
  getRowId={(r) => r.id}
  height={460}
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  colorMode={colorMode.current}
/>
