<script lang="ts">
  import { DataGrid, type DataGridRef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { groupedPersonColumns } from './columns';
  import { people, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(1000);
  const button =
    'rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800';

  let grid: DataGridRef<Person> | undefined = $state();

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  Exports use the current column order, visibility, sorting and filters.
  Grouped headers become merged cells in Excel. Use the toolbar's Export menu
  or call `exportData` on the grid (bind:this).
-->
<div>
  <div class="mb-2 flex gap-2">
    <button type="button" class={button} onclick={() => void grid?.exportData({ format: 'csv', fileName: 'people' })}>
      Download CSV
    </button>
    <button type="button" class={button} onclick={() => void grid?.exportData({ format: 'xlsx', fileName: 'people' })}>
      Download Excel
    </button>
  </div>
  <DataGrid
    bind:this={grid}
    columns={groupedPersonColumns}
    {data}
    getRowId={(r) => r.id}
    height={400}
    selectionMode="multiple"
    toolbarControls={allToolbarControls}
    sidebar={allSidebarTabs}
    colorMode={colorMode.current}
  />
</div>
