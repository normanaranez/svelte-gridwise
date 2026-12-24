<!-- One region's cells for a row (React's `RegionCells`). -->
<script lang="ts">
  import type { RowData } from '@tanstack/svelte-table';
  import type { GridColumn, GridRow } from '../../types';
  import { useGridUi } from '../GridContext';
  import Cell from './Cell.svelte';
  import { cellBgColor } from '../../core/format';

  let { row, columns }: { row: GridRow<RowData>; columns: GridColumn<RowData>[] } = $props();

  const ui = useGridUi();
  const cells = $derived(row.getAllCellsByColumnId());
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
    />
  {/if}
{/each}
