<script lang="ts">
  import { DataGrid, type FetchPageParams } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { fetchPeople } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  // An offset-based API: turn the page number into an offset, so "Last page" can jump straight there.
  // `totalCount` in the response gives the pager its "Page 3 of 12".
  const fetchByPage = (params: FetchPageParams) => fetchPeople({ ...params, pageParam: params.pageIndex * params.pageSize });

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  columns={personColumns}
  fetchPage={fetchByPage}
  getRowId={(r) => r.id}
  height={460}
  pagination
  pageSize={50}
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  colorMode={colorMode.current}
/>
