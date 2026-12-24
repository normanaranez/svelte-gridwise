<script lang="ts">
  import { DataGrid, type DataGridRef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { groupedPersonColumns } from './columns';
  import { people, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(300);

  let grid: DataGridRef<Person> | undefined = $state();

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  Drag a header's edge to resize. Double-click the edge to fit the content.
  "Size columns to fit" stretches or shrinks the columns to the grid's width.
  Resizing a group spreads the change over its children.
-->
<div>
  <div class="mb-2 flex gap-2">
    <button
      type="button"
      class="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
      onclick={() => grid?.autosizeColumns()}
    >
      Autosize all columns
    </button>
    <button
      type="button"
      class="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
      onclick={() => grid?.sizeColumnsToFit()}
    >
      Size columns to fit
    </button>
  </div>
  <DataGrid
    bind:this={grid}
    columns={groupedPersonColumns}
    {data}
    getRowId={(r) => r.id}
    height={400}
    toolbarControls={allToolbarControls}
    sidebar={allSidebarTabs}
    colorMode={colorMode.current}
  />
</div>
