<script lang="ts">
  import { DataGrid, type CellEditParams, type GridColumnDef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { people, type Person } from './mockApi';
  import RatingEditor from './RatingEditor.svelte';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const columns: GridColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'lastName', header: 'Last name' },
    {
      accessorKey: 'rating',
      header: 'Rating',
      size: 200,
      meta: {
        dataType: 'number',
        editable: true,
        editor: RatingEditor,
        valueFormatter: (v) => `${'★'.repeat(Math.round(Number(v)))}${'☆'.repeat(5 - Math.round(Number(v)))} ${Number(v).toFixed(1)}`,
      },
    },
    { accessorKey: 'title', header: 'Title' },
  ];

  // meta.editor accepts your own component (RatingEditor.svelte). It gets the draft value and onChange/onCommit/onCancel.
  let rows = $state.raw(people(50));
  const onCellEdit = ({ rowId, columnId, newValue }: CellEditParams<Person>) => {
    rows = rows.map((r) => (r.id === rowId ? { ...r, [columnId]: newValue } : r));
  };

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  {columns}
  data={rows}
  getRowId={(r) => r.id}
  height={380}
  {onCellEdit}
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  colorMode={colorMode.current}
/>
