<script lang="ts">
  import { DataGrid, type SelectionState } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { fetchPeople } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  let selection = $state.raw<SelectionState | null>(null);

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  "Select all" on an infinite grid selects every row on the server, not only the
  loaded ones. The selection is stored as "all, except these ids".
-->
<div>
  <DataGrid
    toolbarControls={allToolbarControls}
    sidebar={allSidebarTabs}
    columns={personColumns}
    fetchPage={fetchPeople}
    getRowId={(r) => r.id}
    height={400}
    selectionMode="multiple"
    checkboxSelection
    onSelectionChange={(state) => (selection = state)}
    colorMode={colorMode.current}
  />
  <pre class="mt-2 overflow-x-auto rounded bg-zinc-100 p-2 text-xs dark:bg-zinc-900">{JSON.stringify(selection, null, 2)}</pre>
</div>
