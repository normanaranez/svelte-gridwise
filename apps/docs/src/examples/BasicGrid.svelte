<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';

  type Person = { id: string; name: string; role: string };

  const people: Person[] = [
    { id: '1', name: 'Ada Lovelace', role: 'Engineer' },
    { id: '2', name: 'Grace Hopper', role: 'Admiral' },
    { id: '3', name: 'Alan Turing', role: 'Mathematician' },
  ];

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  columns={[
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'role', header: 'Role' },
  ]}
  data={people}
  getRowId={(p) => p.id}
  colorMode={colorMode.current}
/>
