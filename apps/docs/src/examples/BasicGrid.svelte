<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';

  type Person = { id: string; name: string; role: string };

  const people: Person[] = [
    { id: '1', name: 'Ada Lovelace', role: 'Engineer' },
    { id: '2', name: 'Grace Hopper', role: 'Admiral' },
    { id: '3', name: 'Alan Turing', role: 'Mathematician' },
  ];
</script>

<DataGrid
  columns={[
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'role', header: 'Role' },
  ]}
  data={people}
  getRowId={(p) => p.id}
/>
