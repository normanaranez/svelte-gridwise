<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { groupedPersonColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(200);

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  Numbers align right by default. Header and cell alignment are independent:
  here "Email" cells are centred but its header stays left.
-->
<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  columns={groupedPersonColumns}
  {data}
  getRowId={(r) => r.id}
  height={400}
  initialConfig={{ alignment: { email: { align: 'center' }, work: { headerAlign: 'left' } } }}
  colorMode={colorMode.current}
/>
