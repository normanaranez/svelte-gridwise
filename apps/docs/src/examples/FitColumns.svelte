<script lang="ts">
  import { DataGrid, type GridColumnDef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { currency, people, type Person } from './mockApi';

  const data = people(300);
  const usd = currency();

  // The columns fill the grid's width and follow it when the window resizes.
  // Age never grows past 90px, and Status keeps its 120px.
  const columns: GridColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'lastName', header: 'Last name' },
    { accessorKey: 'department', header: 'Department' },
    { accessorKey: 'age', header: 'Age', size: 70, maxSize: 90, meta: { dataType: 'number' } },
    { accessorKey: 'salary', header: 'Salary', meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
    { accessorKey: 'status', header: 'Status', size: 120, meta: { fit: false } },
  ];

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid {columns} {data} getRowId={(r) => r.id} height={400} fitColumns colorMode={colorMode.current} />
