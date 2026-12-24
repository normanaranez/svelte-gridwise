<script lang="ts">
  import { DataGrid, type CellEditParams, type GridColumnDef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { people, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const STATUSES = [
    { label: 'Active', value: 'active' },
    { label: 'On leave', value: 'on-leave' },
    { label: 'Inactive', value: 'inactive' },
  ];

  const columns: GridColumnDef<Person>[] = [
    {
      accessorKey: 'firstName',
      header: 'First name',
      meta: { editable: true, validate: (v) => (String(v ?? '').trim() ? null : 'First name is required') },
    },
    { accessorKey: 'lastName', header: 'Last name', meta: { editable: true } },
    { accessorKey: 'title', header: 'Title', meta: { editable: true } },
    { accessorKey: 'status', header: 'Status', meta: { editable: true, editor: 'select', editorOptions: STATUSES } },
    { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date', editable: true } },
  ];

  // Row editing: every editable cell of the row opens at once. Tab moves between them without
  // saving, Enter saves the whole row as one batch, Escape discards it. Leaving the row saves it.
  let rows = $state.raw(people(50));
  let last = $state('');

  const onCellsEdit = (edits: CellEditParams<Person>[]) => {
    rows = rows.map((r) => {
      const mine = edits.filter((e) => e.rowId === r.id);
      return mine.length ? mine.reduce((acc, e) => ({ ...acc, [e.columnId]: e.newValue }), r) : r;
    });
    last = edits.map((e) => `${e.columnId}: ${String(e.oldValue)} → ${String(e.newValue)}`).join(', ');
  };

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<div style:display="grid" style:gap="8px">
  <DataGrid
    {columns}
    data={rows}
    getRowId={(r) => r.id}
    height={380}
    editMode="row"
    {onCellsEdit}
    toolbarControls={allToolbarControls}
    sidebar={allSidebarTabs}
    colorMode={colorMode.current}
  />
  <p style:margin="0" style:font-size="13px" aria-live="polite">
    {last ? `Last saved row: ${last}` : 'Edit a row and press Enter to save it.'}
  </p>
</div>
