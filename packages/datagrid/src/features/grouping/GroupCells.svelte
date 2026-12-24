<!--
  One region's cells of a group row (React's `GroupCells` in `GroupRow.tsx`): the label cell (toggle, column name, value,
  count), the group checkbox, and aggregates (TanStack's or the server's). Children sit flush against their tags, so
  `textContent` matches React's (copy reads it).
-->
<script lang="ts">
  import type { RowData } from '@tanstack/svelte-table';
  import type { GridColumn, GridRow } from '../../types';
  import { useGridUi } from '../../components/GridContext';
  import Icon from '../../components/Icon.svelte';
  import Checkbox from '../selection/Checkbox.svelte';
  import { formatValue } from '../../core/format';
  import { SELECT_COLUMN_ID, isBlankGroupValue } from '../../core/columns';
  import { getAggregatedValue, leafRowsOf } from './useRowGrouping';
  import { isServerNode } from './serverGroups';
  import { toggleGroupRow } from './toggleGroup';

  let { row, columns, first }: { row: GridRow<RowData>; columns: GridColumn<RowData>[]; first: string | undefined } = $props();

  const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;

  const ui = useGridUi();
  const grid = ui.grid;
  const leaves = $derived(leafRowsOf(row));
  // Server grouping: the row is a group node from fetchGroups.
  const node = $derived(isServerNode(row.original) && row.original.__dgServer === 'group' ? row.original : null);
  const groupColumnId = $derived(node ? node.columnId : row.groupingColumnId);
  const groupValue = $derived(node ? ('value' in node.group ? node.group.value : node.group.key) : row.groupingValue);
  const count = $derived(node ? node.group.count : leaves.length);
  const focusedColumn = $derived.by(() => {
    const focused = grid.table.getFocusedCell();
    return focused?.row.id === row.id ? focused.column.id : undefined;
  });
  const expanded = $derived(row.getIsExpanded());
  const multiple = $derived(ui.props.selectionMode === 'multiple');

  const labelText = $derived(
    isBlankGroupValue(groupValue)
      ? grid.locale.groupBlank
      : formatValue(groupValue, node ? undefined : row.original, groupColumnId ? grid.getColumnInfo(groupColumnId)?.meta : undefined, grid.locale.code),
  );

  const aggregate = (column: GridColumn<RowData>): string | null => {
    if (node) {
      const value = node.group.aggregates?.[column.id];
      return value === undefined ? null : formatValue(value, undefined, column.columnDef.meta, grid.locale.code);
    }
    if (column.columnDef.meta?.aggregation) return formatValue(getAggregatedValue(leaves, column), undefined, column.columnDef.meta, grid.locale.code);
    return null;
  };

  const onmousedown = (e: MouseEvent, column: GridColumn<RowData>) => {
    if (e.button === 0 && column.id !== SELECT_COLUMN_ID) grid.table.setFocusedCell(row.id, column.id);
  };
  const oncontextmenu = (e: MouseEvent, column: GridColumn<RowData>) => {
    if (!ui.props.cellContextMenu || column.id === SELECT_COLUMN_ID) return;
    e.preventDefault();
    grid.table.setFocusedCell(row.id, column.id);
    ui.openCellMenu({ rowId: row.id, columnId: column.id, anchor: e.currentTarget as HTMLElement });
  };
</script>

{#each columns as column (column.id)}
  {const isLabelCell = $derived(column.id === first)}
  {const align = $derived(isLabelCell ? 'left' : column.id === SELECT_COLUMN_ID ? 'center' : grid.actions.getAlign(column.id).align)}
  <div
    role="gridcell"
    data-col-id={column.id}
    data-focused={focusedColumn === column.id || undefined}
    tabindex={focusedColumn === column.id ? 0 : -1}
    onmousedown={(e) => onmousedown(e, column)}
    oncontextmenu={(e) => oncontextmenu(e, column)}
    class="dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border bg-dg-header {justify[align]}"
    style:width="{column.getSize()}px"
    style:height="{ui.rowHeight}px"
  >{#if isLabelCell}<span class="flex min-w-0 items-center gap-1" style:padding-inline-start="{row.depth * 16}px"><button
          type="button"
          aria-label={expanded ? grid.locale.collapseRow : grid.locale.expandRow}
          aria-expanded={expanded}
          onclick={(e) => {
            e.stopPropagation();
            toggleGroupRow(row);
          }}
          class="rounded p-0.5 hover:bg-dg-hover"
        ><Icon name={expanded ? 'chevron-down' : 'chevron-right'} /></button><span class="truncate font-semibold">{groupColumnId ? `${grid.getLabel(groupColumnId)}: ` : ''}{labelText}</span><span class="text-dg-muted">{grid.locale.groupRowCount(count)}</span></span
      >{:else if column.id === SELECT_COLUMN_ID && multiple}{const state = $derived(grid.selection.checkState(row.id))}<Checkbox
        disabled={!!node && !grid.serverGroups?.loadedRows(node.path).length}
        checked={state === 'checked'}
        indeterminate={state === 'mixed'}
        label={`${grid.locale.selectRow} ${String(groupValue ?? '')}`.trim()}
        onChange={(e) => grid.selection.toggle(row.id, grid.rows.findIndex((r) => r.id === row.id), e.shiftKey)}
      />{:else}{aggregate(column) ?? ''}{/if}</div>
{/each}
