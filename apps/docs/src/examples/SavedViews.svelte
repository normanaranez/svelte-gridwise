<script lang="ts">
  import { DataGrid, type GridView } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people } from './mockApi';
  import { allToolbarControls } from './toolbar';

  const data = people(500);

  const columnOrder = personColumns.map((c) => ('accessorKey' in c ? String(c.accessorKey) : String(c.id)));
  const base = {
    version: 1,
    columnOrder,
    columnSizing: {},
    columnVisibility: {},
    columnPinning: { left: [], right: [] },
    sorting: [],
    columnFilters: [],
    alignment: {},
  };

  // Built-in views are read-only; users can save their own from the Views tab.
  const views: GridView[] = [
    {
      id: 'top-earners',
      name: 'Top earners',
      readOnly: true,
      config: { ...base, sorting: [{ id: 'salary', desc: true }], columnVisibility: { email: false, age: false } },
    },
    {
      id: 'engineering',
      name: 'Engineering',
      readOnly: true,
      config: { ...base, columnFilters: [{ id: 'department', value: { kind: 'set', values: ['Engineering'] } }] },
    },
  ];

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  toolbarControls={allToolbarControls}
  columns={personColumns}
  {data}
  getRowId={(r) => r.id}
  height={460}
  {views}
  storageKey="views-example"
  sidebar={{ tabs: ['views', 'columns', 'filters'], defaultTab: 'views' }}
  initialConfig={{ sidebarOpen: true }}
  colorMode={colorMode.current}
/>
