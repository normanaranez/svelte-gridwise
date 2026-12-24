<script lang="ts">
  import { DataGrid, localStorageAdapter } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(300);
  const storage = localStorageAdapter('docs');

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  Move, resize, sort or filter, then reload the page: the layout comes back.
  Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z undo and redo layout changes.
-->
<DataGrid
  columns={personColumns}
  {data}
  getRowId={(r) => r.id}
  height={420}
  {storage}
  storageKey="persistence-example"
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  colorMode={colorMode.current}
/>
