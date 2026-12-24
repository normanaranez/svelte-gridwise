<script lang="ts">
  import { DataGrid, type GridColumnDef } from '@gridwise/svelte';
  import '@gridwise/svelte/styles.css';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  type Employee = {
    id: string;
    name: string;
    team: string;
    salary: number;
  };

  const columns: GridColumnDef<Employee>[] = [
    { accessorKey: 'name', header: 'Name' },
    {
      accessorKey: 'team',
      header: 'Team',
      meta: { filterType: 'set' },
    },
    {
      accessorKey: 'salary',
      header: 'Salary',
      meta: { dataType: 'number' },
    },
  ];

  const rows: Employee[] = [
    { id: '1', name: 'Ada Lovelace', team: 'Research', salary: 182000 },
    { id: '2', name: 'Grace Hopper', team: 'Platform', salary: 176000 },
    { id: '3', name: 'Alan Turing', team: 'Research', salary: 171000 },
    { id: '4', name: 'Katherine Johnson', team: 'Data', salary: 168000 },
    { id: '5', name: 'Edsger Dijkstra', team: 'Platform', salary: 159000 },
    { id: '6', name: 'Barbara Liskov', team: 'Data', salary: 174000 },
  ];

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  {columns}
  data={rows}
  getRowId={(row) => row.id}
  selectionMode="multiple"
  checkboxSelection
  height={420}
  colorMode={colorMode.current}
/>
