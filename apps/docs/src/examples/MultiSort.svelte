<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(1000);

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  Click a header to sort; Shift+click (or Shift+Enter) adds a secondary sort.
  The small numbers next to the arrows show the sort order.
-->
<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  columns={personColumns}
  {data}
  getRowId={(r) => r.id}
  height={420}
  initialConfig={{ sorting: [{ id: 'department', desc: false }, { id: 'salary', desc: true }] }}
  colorMode={colorMode.current}
/>
