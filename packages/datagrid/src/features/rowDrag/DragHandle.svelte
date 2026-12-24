<!-- A row's grip (React's `DragHandle` in `DragColumn.tsx`). -->
<script lang="ts">
  import type { RowData } from '@tanstack/svelte-table';
  import type { GridRow } from '../../types';
  import { useGridUi } from '../../components/GridContext';
  import Icon from '../../components/Icon.svelte';

  let { row }: { row: GridRow<RowData> } = $props();

  const ui = useGridUi();
  const rowDrag = $derived(ui.rowDrag);
  const disabled = $derived(rowDrag.disabled);
  // Roving: only the focused row's grip is a tab stop (Shift+Tab from its cell).
  const focused = $derived(ui.grid.table.getFocusedCell()?.row.id === row.id);
</script>

{#if rowDrag.canDrag(row)}<button
    type="button"
    data-dg-drag-handle=""
    aria-label={ui.grid.locale.rowDragHandle}
    aria-disabled={disabled || undefined}
    tabindex={focused ? 0 : -1}
    onmousedown={(e) => rowDrag.onHandleMouseDown(row, e)}
    onkeydown={(e) => rowDrag.onHandleKeyDown(row, e)}
    onclick={(e) => e.stopPropagation()}
    class="dg-drag-handle flex size-6 items-center justify-center rounded text-dg-muted {disabled
      ? 'cursor-not-allowed opacity-40'
      : 'cursor-grab hover:text-dg-text'} {ui.classNames.rowDragHandle ?? ''}"><Icon name="grip" class="size-3.5" /></button
  >{/if}
