<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { groupedPersonColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(500);

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  Pinned columns stay put while the middle scrolls sideways. Pinning a child
  pins its whole group. Use the header menu or Ctrl/Cmd+Shift+P to cycle.
-->
<div style:max-width="760px">
  <DataGrid
    toolbarControls={allToolbarControls}
    sidebar={allSidebarTabs}
    columns={groupedPersonColumns}
    {data}
    getRowId={(r) => r.id}
    height={420}
    initialConfig={{ columnPinning: { left: ['firstName', 'lastName'], right: ['joined'] } }}
    colorMode={colorMode.current}
  />
</div>
