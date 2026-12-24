<!--
  One body cell (React's `Cell.tsx`). React memoizes cells and passes state in as props; here the props are the same
  and Svelte updates only what they touch. Parts that arrive with later feature groups (Phase 4): the editor, the
  checkbox editor, edit status and errors (group 8), the fill handle (group 8), the cell menu (group 5).
-->
<script lang="ts">
  import { FlexRender, type RowData } from '@tanstack/svelte-table';
  import type { GridCell } from '../../types';
  import { useGridUi } from '../GridContext';
  import CellErrorBoundary from './CellErrorBoundary.svelte';
  import { formatValue } from '../../core/format';
  import { isSystemColumn } from '../../core/columns';

  const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
  const textAlign = { left: 'text-start', center: 'text-center', right: 'text-end' } as const;

  let {
    cell,
    align,
    colIndex,
    selected,
    focused,
    edges,
    rowHeight,
    width,
    bg,
  }: {
    cell: GridCell<RowData>;
    align: 'left' | 'center' | 'right';
    /** `aria-colindex`. */
    colIndex: number | undefined;
    selected: boolean;
    focused: boolean;
    edges: { top: boolean; bottom: boolean; left: boolean; right: boolean } | null;
    rowHeight: number | undefined;
    width: number;
    /** `meta.cellBgColor` resolved for this cell. */
    bg?: string | undefined;
  } = $props();

  const ui = useGridUi();
  const column = $derived(cell.column);
  const info = $derived(ui.grid.getColumnInfo(column.id));
  const hasRenderer = $derived(isSystemColumn(column.id) || (info?.def as { cell?: unknown } | undefined)?.cell !== undefined);
  const value = $derived(cell.getValue());

  const onmousedown = (e: MouseEvent) => {
    if (e.button !== 0 || isSystemColumn(column.id)) return;
    cell.getSelectionStartHandler()(e);
  };
  const onmouseenter = (e: MouseEvent) => {
    if (ui.grid.table._isSelectingCells) cell.getSelectionExtendHandler()(e);
  };
  const onclick = (e: MouseEvent) => ui.props.onCellClick?.({ row: cell.row, columnId: column.id, value, event: e });
  const oncontextmenu = (e: MouseEvent) => {
    if (ui.props.onCellContextMenu) {
      e.preventDefault();
      ui.props.onCellContextMenu({ row: cell.row, columnId: column.id, value, event: e });
    }
    if (ui.props.cellContextMenu && !isSystemColumn(column.id)) {
      e.preventDefault();
      // Outside the selected range, the menu is about this cell: make it the focused one.
      if (!selected) ui.grid.table.setFocusedCell(cell.row.id, column.id);
      ui.openCellMenu({ rowId: cell.row.id, columnId: column.id, anchor: e.currentTarget as HTMLElement });
    }
  };
</script>

<!-- Cells take keys through the grid's keyboard navigation (roving tabindex), as in React. -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<div
  role="gridcell"
  aria-colindex={colIndex}
  aria-selected={selected || undefined}
  data-col-id={column.id}
  data-range={selected || undefined}
  data-focused={focused || undefined}
  data-edge-top={edges?.top || undefined}
  data-edge-bottom={edges?.bottom || undefined}
  data-edge-start={edges?.left || undefined}
  data-edge-end={edges?.right || undefined}
  tabindex={focused ? 0 : -1}
  data-bg={bg ? true : undefined}
  {onmousedown}
  {onmouseenter}
  {onclick}
  {oncontextmenu}
  class="dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border {justify[align]} {ui.classNames.cell ?? ''}"
  style:width="{width}px"
  style:min-height={rowHeight === undefined ? undefined : `${rowHeight}px`}
  style:--dg-cell-bg={bg}
>
  <div class="dg-cell-content min-w-0 truncate {textAlign[align]}">
    {#if hasRenderer}
      <CellErrorBoundary resetKey={value} onError={(error) => ui.onRenderError?.(error, { rowId: cell.row.id, columnId: column.id })}>
        <FlexRender {cell} />
        {#snippet fallback()}
          <span class="text-dg-danger" role="img" aria-label={ui.grid.locale.renderError} title={ui.grid.locale.renderError}>
            ⚠ {ui.grid.locale.renderError}
          </span>
        {/snippet}
      </CellErrorBoundary>
    {:else}
      {formatValue(value, cell.row.original, column.columnDef.meta, ui.grid.locale.code)}
    {/if}
  </div>
</div>
