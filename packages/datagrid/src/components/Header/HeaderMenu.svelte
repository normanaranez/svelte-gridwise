<!-- React's `HeaderMenu.tsx`: a column's menu, opened from its header (button, right-click, Shift+F10 / ContextMenu). -->
<script lang="ts" generics="TData extends RowData">
  import type { RowData } from '@tanstack/svelte-table';
  import type { GridColumn } from '../../types';
  import { useGridUi } from '../GridContext';
  import Menu from '../Menu/Menu.svelte';
  import { headerMenuItems } from './headerMenuItems';

  let {
    column,
    isGroup,
    anchor,
    open,
    onClose,
    onRename,
  }: {
    column: GridColumn<TData>;
    isGroup: boolean;
    anchor: HTMLElement | null;
    open: boolean;
    onClose: () => void;
    /** Starts renaming the column; left out when it can't be renamed. */
    onRename: (() => void) | undefined;
  } = $props();

  const ui = useGridUi<TData>();
  // React mounts the menu only while open; here it stays mounted (portal.ts), so build the entries only while open.
  const items = $derived(open ? headerMenuItems(ui, column, isGroup, onRename) : []);
</script>

<Menu
  {open}
  {anchor}
  container={ui.portal}
  {onClose}
  {items}
  label={ui.grid.locale.columnMenu(ui.grid.getLabel(column.id))}
  placement="bottom-end"
/>
