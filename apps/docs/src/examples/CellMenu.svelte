<script lang="ts">
  import { DataGrid, type ContextMenuParams } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(200);

  // Right-click a cell (or press Shift+F10 on it). The menu is extended with one item of our own.
  const items = ({ kind, row, defaultItems }: ContextMenuParams<Person>) =>
    kind === 'cell' && row
      ? [
          ...defaultItems,
          {
            id: 'email',
            label: `Email ${row.original.firstName}`,
            separatorBefore: true,
            onSelect: () => window.open(`mailto:${row.original.email}`),
          },
        ]
      : defaultItems;

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  columns={personColumns}
  {data}
  getRowId={(r) => r.id}
  height={420}
  cellContextMenu
  getContextMenuItems={items}
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  colorMode={colorMode.current}
/>
