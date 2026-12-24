import { renderComponent, type CellContext, type RowData } from '@tanstack/svelte-table';
import type { GridFeatures } from '../../core/features';
import type { GridColumnDef } from '../../types';
import { SELECT_COLUMN_ID } from '../../core/columns';
import SelectAllCheckbox from './SelectAllCheckbox.svelte';
import RowCheckbox from './RowCheckbox.svelte';

/** The checkbox column, pinned to the start edge (React's `SelectionColumn.tsx`; its components are `.svelte` files). */
export function createSelectionColumn<TData extends RowData>(): GridColumnDef<TData> {
  return {
    id: SELECT_COLUMN_ID,
    size: 44,
    minSize: 44,
    maxSize: 44,
    enableSorting: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    enableResizing: false,
    enableHiding: false,
    enableCellSelection: false,
    header: () => renderComponent(SelectAllCheckbox, {}),
    cell: (ctx: CellContext<GridFeatures, RowData, unknown>) => renderComponent(RowCheckbox, { row: ctx.row }),
    meta: { label: 'Selection', align: 'center', headerAlign: 'center', exportable: false, movable: false },
  } as unknown as GridColumnDef<TData>;
}
