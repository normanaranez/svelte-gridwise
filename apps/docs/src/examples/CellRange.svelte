<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { personColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(500);
</script>

<!--
  Drag across cells (or Shift+arrows) to select a range, then Ctrl/Cmd+C.
  The copy is tab-separated, so it pastes straight into Excel or Sheets.
-->
<DataGrid
  columns={personColumns}
  {data}
  getRowId={(r) => r.id}
  height={420}
  cellSelection
  copyHeaders
  showSelectionSummary
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
/>
