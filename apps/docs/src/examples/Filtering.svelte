<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(2000);

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  Text, number, date and set filters are picked from `meta.filterType`
  or `meta.dataType`. Floating filters add a quick-filter row under the headers.
-->
<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  columns={personColumns}
  {data}
  getRowId={(r) => r.id}
  height={460}
  floatingFilters
  initialConfig={{ columnFilters: [{ id: 'age', value: { kind: 'number', op: 'greaterThanOrEqual', value: 40 } }] }}
  colorMode={colorMode.current}
/>
