<script lang="ts">
  import { DataGrid, type GridColumnDef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import EditPanel from './EditPanel.svelte';
  import { people, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const columns: GridColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'lastName', header: 'Last name' },
    { accessorKey: 'title', header: 'Title' },
    { accessorKey: 'status', header: 'Status', size: 120 },
  ];

  // A form in the panel. Typing here never triggers grid shortcuts, and Escape returns to the row.
  let rows = $state.raw(people(100));

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  {columns}
  data={rows}
  getRowId={(r) => r.id}
  height={420}
  colorMode={colorMode.current}
>
  {#snippet renderDetail(row)}
    <EditPanel person={row.original} onSave={(next) => (rows = rows.map((r) => (r.id === next.id ? next : r)))} />
  {/snippet}
</DataGrid>
