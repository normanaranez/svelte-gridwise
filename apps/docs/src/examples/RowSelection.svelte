<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(500);
  let selected = $state.raw<Person[]>([]);

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  Click a row to select it, Ctrl/Cmd+click to toggle, Shift+click for a range.
  Inactive employees can't be selected.
-->
<div>
  <DataGrid
    toolbarControls={allToolbarControls}
    sidebar={allSidebarTabs}
    columns={personColumns}
    {data}
    getRowId={(r) => r.id}
    height={400}
    selectionMode="multiple"
    checkboxSelection
    isRowSelectable={(r) => r.status !== 'inactive'}
    onSelectionChange={(_state, rows) => (selected = rows)}
    colorMode={colorMode.current}
  />
  <p class="mt-2 text-sm text-zinc-600 dark:text-zinc-400" aria-live="polite">
    {selected.length} selected{selected.length > 0
      ? `: ${selected
          .slice(0, 3)
          .map((p) => p.firstName)
          .join(', ')}${selected.length > 3 ? '…' : ''}`
      : ''}
  </p>
</div>
