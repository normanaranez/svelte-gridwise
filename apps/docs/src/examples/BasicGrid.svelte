<script lang="ts">
  import { DataGrid, type GridColumnDef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { people, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  // Define columns once in the script (not inline in the markup), so they stay stable.
  const columns: GridColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'lastName', header: 'Last name' },
    { accessorKey: 'email', header: 'Email', size: 260 },
    { accessorKey: 'age', header: 'Age', size: 90, meta: { dataType: 'number' } },
    { accessorKey: 'department', header: 'Department', meta: { filterType: 'set' } },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
  ];

  const data = people(500);

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  {columns}
  {data}
  getRowId={(row) => row.id}
  height={420}
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  colorMode={colorMode.current}
/>
