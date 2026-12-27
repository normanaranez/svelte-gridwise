<script lang="ts">
  import { DataGrid, type DataGridRef } from '@gridwise/svelte';
  import { groupedPersonColumns } from './columns';
  import { people, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(1000);
  const button =
    'rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800';

  let grid: DataGridRef<Person> | undefined = $state();
</script>

<!--
  Exports use the current column order, visibility, sorting and filters.
  Grouped headers become merged cells in Excel. Use the toolbar's Export menu
  or call `exportData` on the grid (bind:this). `exportDefaults` names the file and the sheet for both.
-->
<div>
  <div class="mb-2 flex gap-2">
    <button type="button" class={button} onclick={() => void grid?.exportData({ format: 'csv' })}>
      Download CSV
    </button>
    <button type="button" class={button} onclick={() => void grid?.exportData({ format: 'xlsx' })}>
      Download Excel
    </button>
    <button type="button" class={button} onclick={() => void grid?.exportData({ format: 'csv', columns: ['lastName', 'salary'], csvDelimiter: ';', csvDecimal: ',' })}>
      Download names and salaries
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
    exportDefaults={{ fileName: 'people', sheetName: 'People' }}
  />
</div>
