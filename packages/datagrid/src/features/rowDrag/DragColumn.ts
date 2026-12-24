/**
 * React's `DragColumn.tsx`: the grip column (`rowDrag`). Its cells (`DragHandle`, `DragHeader`) are `.svelte` files.
 */
import { renderComponent, type CellContext, type RowData } from '@tanstack/svelte-table';
import type { GridFeatures } from '../../core/features';
import type { GridColumnDef } from '../../types';
import { DRAG_COLUMN_ID } from '../../core/columns';
import DragHandle from './DragHandle.svelte';
import DragHeader from './DragHeader.svelte';

/** The grip column (`rowDrag`), pinned to the start edge. */
export function createDragColumn<TData extends RowData>(): GridColumnDef<TData> {
  return {
    id: DRAG_COLUMN_ID,
    size: 32,
    minSize: 32,
    maxSize: 32,
    enableSorting: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    enableResizing: false,
    enableHiding: false,
    enableCellSelection: false,
    header: () => renderComponent(DragHeader, {}),
    cell: (ctx: CellContext<GridFeatures, RowData, unknown>) => renderComponent(DragHandle, { row: ctx.row }),
    meta: { label: 'Drag', align: 'center', headerAlign: 'center', exportable: false, movable: false },
  } as unknown as GridColumnDef<TData>;
}
