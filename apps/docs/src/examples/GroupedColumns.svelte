<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { groupedPersonColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(300);
</script>

<!--
  Columns with `columns: [...]` become header groups. Drag a child header:
  it only moves among its siblings. Drag a group header: the whole group moves.
-->
<DataGrid
  columns={groupedPersonColumns}
  {data}
  getRowId={(r) => r.id}
  height={420}
  aria-label="Employees"
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
/>
