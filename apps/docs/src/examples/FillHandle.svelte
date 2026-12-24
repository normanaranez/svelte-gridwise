<script lang="ts">
  import { DataGrid, type CellEditParams, type GridColumnDef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  interface Task {
    id: string;
    task: string;
    owner: string;
    status: string;
    hours: number;
  }

  const columns: GridColumnDef<Task>[] = [
    { accessorKey: 'task', header: 'Task', size: 220, meta: { editable: true } },
    { accessorKey: 'owner', header: 'Owner', meta: { editable: true } },
    { accessorKey: 'status', header: 'Status', meta: { editable: true, editor: 'select', editorOptions: ['To do', 'Doing', 'Done'].map((s) => ({ label: s, value: s })) } },
    { accessorKey: 'hours', header: 'Hours', meta: { dataType: 'number', editable: true } },
  ];

  const initial: Task[] = Array.from({ length: 14 }, (_, i) => ({
    id: `t${i + 1}`,
    task: ['Design review', 'Write tests', 'Fix login bug', 'Update docs', 'Release notes', 'Plan sprint', 'Triage issues'][i % 7] as string,
    owner: i < 2 ? 'Ana' : '',
    status: i === 0 ? 'Doing' : 'To do',
    hours: i < 2 ? (i ? 3 : 2) : 0,
  }));

  // Select a cell (or a block), then drag the small square at its corner down or across to copy it.
  // Ctrl/Cmd+D fills the selection down from its first row. Ctrl/Cmd+Z undoes a whole fill.
  let rows = $state.raw(initial);
  const onCellsEdit = (edits: CellEditParams<Task>[]) => {
    rows = rows.map((r) => {
      const mine = edits.filter((e) => e.rowId === r.id);
      return mine.length ? mine.reduce((acc, e) => ({ ...acc, [e.columnId]: e.newValue }), r) : r;
    });
  };

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  {columns}
  data={rows}
  getRowId={(r) => r.id}
  height={420}
  fillHandle
  {onCellsEdit}
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  colorMode={colorMode.current}
/>
