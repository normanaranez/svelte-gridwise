<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { groupedPersonColumns } from './columns';
  import { people } from './mockApi';
  import { allToolbarControls } from './toolbar';

  const data = people(300);

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  The sidebar lists every column as a tree: show/hide, search, pin, align,
  and drag to reorder with the same rules as the headers.
-->
<DataGrid
  toolbarControls={allToolbarControls}
  columns={groupedPersonColumns}
  {data}
  getRowId={(r) => r.id}
  height={460}
  sidebar={{ position: 'right', columns: true, filters: true, views: true, defaultTab: 'columns' }}
  initialConfig={{ sidebarOpen: true }}
  colorMode={colorMode.current}
/>
