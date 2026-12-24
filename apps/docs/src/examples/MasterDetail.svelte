<script lang="ts">
  import { DataGrid, type GridColumnDef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import CustomerDetail from './CustomerDetail.svelte';
  import { people, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const customers = people(300);

  const columns: GridColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'lastName', header: 'Last name' },
    { accessorKey: 'department', header: 'Department' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'status', header: 'Status', size: 120 },
  ];

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  Click the arrow, or press Alt+Enter on any cell, to open a row. Tab moves into the open
  panel, and Escape brings you back to the row. The panel can hold anything, here a nested grid.
-->
<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  {columns}
  data={customers}
  getRowId={(r) => r.id}
  height={480}
  colorMode={colorMode.current}
>
  {#snippet renderDetail(row)}
    <CustomerDetail person={row.original} />
  {/snippet}
</DataGrid>
