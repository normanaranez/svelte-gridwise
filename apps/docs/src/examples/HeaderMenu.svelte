<script lang="ts">
  import { DataGrid, type ContextMenuItem, type ContextMenuParams } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(300);

  // Return the menu you want: keep `defaultItems`, drop some, or add your own.
  // Open the header menu with the ⋮ button, Shift+F10 or the context-menu key.
  function getContextMenuItems(params: ContextMenuParams<Person>): ContextMenuItem[] {
    return [
      ...params.defaultItems,
      {
        id: 'copy-id',
        label: `Copy column id “${params.columnId}”`,
        separatorBefore: true,
        onSelect: () => void navigator.clipboard.writeText(params.columnId),
      },
    ];
  }

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  columns={personColumns}
  {data}
  getRowId={(r) => r.id}
  height={420}
  {getContextMenuItems}
  colorMode={colorMode.current}
/>
