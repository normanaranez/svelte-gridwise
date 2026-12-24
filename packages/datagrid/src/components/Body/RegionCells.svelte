<!-- One region's cells for a row (React's `RegionCells`). -->
<script lang="ts">
  import type { RowData } from '@tanstack/svelte-table';
  import type { GridColumn, GridRow } from '../../types';
  import { useGridUi } from '../GridContext';
  import Cell from './Cell.svelte';
  import { cellBgColor } from '../../core/format';
  import type { EditingInternal } from '../../features/editing/useCellEditing.svelte';

  let { row, columns }: { row: GridRow<RowData>; columns: GridColumn<RowData>[] } = $props();

  const ui = useGridUi();
  const cells = $derived(row.getAllCellsByColumnId());
  const edit = ui.grid.editing as EditingInternal<RowData>;
  const editsOn = $derived(edit.hasEditableColumns);
</script>

{#each columns as column (column.id)}
  {const cell = $derived(cells[column.id])}
  {#if cell}
    {const selected = $derived(cell.getIsSelected())}
    <Cell
      {cell}
      align={ui.grid.actions.getAlign(column.id).align}
      colIndex={ui.layout.ariaColIndex.get(column.id)}
      {selected}
      focused={cell.getIsFocused()}
      edges={selected ? cell.getSelectionEdges() : null}
      rowHeight={ui.dynamicRowHeight ? ui.rowHeight : undefined}
      width={column.getSize()}
      bg={cellBgColor(cell.getValue(), row.original, column.columnDef.meta)}
      fillCorner={ui.fill.corner?.rowId === row.id && ui.fill.corner.columnId === column.id}
      fillPreview={ui.fill.dragging && ui.fill.isPreview(row.id, column.id)}
      editable={editsOn ? edit.isEditable(row, column.id) : undefined}
      editing={editsOn ? edit.hasDraft(row.id, column.id) : undefined}
      editorActive={editsOn ? edit.active?.rowId === row.id && edit.active.columnId === column.id : undefined}
      editStatus={editsOn ? edit.getStatus(row.id, column.id) : undefined}
      editError={editsOn ? edit.getError(row.id, column.id) : undefined}
    />
  {/if}
{/each}
