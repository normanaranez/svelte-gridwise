<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { personColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(500);
</script>

<!-- Client data, one page at a time. The pager offers 10, 25, 50 or 100 rows per page. -->
<DataGrid
  columns={personColumns}
  {data}
  getRowId={(r) => r.id}
  height={460}
  pagination
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
/>
