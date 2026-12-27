<script lang="ts">
  import { DataGrid, ar } from '@gridwise/svelte';
  import { personColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(300);
</script>

<!--
  In RTL, pinned-left columns sit on the right edge, arrow keys are mirrored,
  and resize handles flip sides.
-->
<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  columns={personColumns}
  {data}
  getRowId={(r) => r.id}
  height={420}
  dir="rtl"
  locale={ar}
  initialConfig={{ columnPinning: { left: ['firstName'], right: [] } }}
/>
