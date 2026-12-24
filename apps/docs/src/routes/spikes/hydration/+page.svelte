<!--
  Spike S5 (e2e/spikes/hydration.spec.ts): a grid whose rows and columns all fit, so its DOM after mount is exactly the
  server's and any hydration difference shows. The docs examples' grids are bigger: the virtualizer drops the rows the
  server rendered past the viewport once it measures. Was Getting Started's three-row grid until that page was ported.
-->
<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';

  type Person = { id: string; name: string; role: string };

  const people: Person[] = [
    { id: '1', name: 'Ada Lovelace', role: 'Engineer' },
    { id: '2', name: 'Grace Hopper', role: 'Admiral' },
    { id: '3', name: 'Alan Turing', role: 'Mathematician' },
  ];
</script>

<h1>Hydration spike</h1>

<DataGrid
  columns={[
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'role', header: 'Role' },
  ]}
  data={people}
  getRowId={(p) => p.id}
  selectionMode="multiple"
  checkboxSelection
  toolbarControls={{ search: true, undoRedo: true, export: true }}
  sidebar={{ columns: true, filters: true, views: true }}
/>
