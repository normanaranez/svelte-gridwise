<script lang="ts">
  import { DataGrid, type GridColumnDef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { groupedPersonColumns } from './columns';
  import { people, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(300);

  // "ID" is locked: it can't be moved and nothing can be dropped before it.
  // Keyboard: focus a header, press Space, move with the arrows, Space to drop.
  const columns: GridColumnDef<Person>[] = [
    { accessorKey: 'id', header: 'ID', size: 90, meta: { lockPosition: true } },
    ...groupedPersonColumns,
  ];

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  {columns}
  {data}
  getRowId={(r) => r.id}
  height={420}
  onColumnOrderChange={(order, { columnId }) => console.info('moved', columnId, order)}
  colorMode={colorMode.current}
/>
