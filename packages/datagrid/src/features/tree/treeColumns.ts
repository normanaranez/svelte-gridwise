/**
 * React's `treeColumns.tsx`. The cell markup moved to `TreeCell.svelte`; the locale reaches it through `getLocale`
 * (React reads it from the grid's context).
 */
import { untrack } from 'svelte';
import { renderComponent, type RowData } from '@tanstack/svelte-table';
import type { GridColumnDef, GridRow, TreeDataCommonOptions } from '../../types';
import { asShape, resolveColumnId, type ColumnDefShape } from '../../core/columns';
import { aggregate } from '../grouping/aggregations';
import type { GridLocale } from '../i18n/locales/en';
import TreeCell from './TreeCell.svelte';
import { leafDescendantsOf, TREE_COLUMN_ID, type TreeModel } from './treeData';
import { SET_LEAF_READER } from '../editing/overlay';

/** Mutable holder so column accessors always read the latest tree. */
export interface TreeRef<TData> {
  current: TreeModel<TData> | null;
}

/** Reads `a.b.c` from an object, like TanStack's `accessorKey`. */
function readPath(row: unknown, key: string): unknown {
  let value: unknown = row;
  for (const part of key.split('.')) {
    if (value === null || typeof value !== 'object') return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

/**
 * Wraps every leaf column's accessor for tree data: filler rows (no data) read
 * as `undefined`, and columns with `meta.aggregation` show the aggregate of a
 * parent's leaf rows, so sorting, filtering and export all see the same value.
 */
export function wrapColumnsForTree<TData extends RowData>(
  defs: ReadonlyArray<GridColumnDef<TData>>,
  tree: TreeRef<TData>,
): GridColumnDef<TData>[] {
  const wrap = (shape: ColumnDefShape): ColumnDefShape => {
    if (shape.columns?.length) return { ...shape, columns: shape.columns.map(wrap) };
    const { accessorFn, accessorKey } = shape;
    if (typeof accessorFn !== 'function' && typeof accessorKey !== 'string') return shape;
    const read = (row: TData, index: number): unknown =>
      typeof accessorFn === 'function'
        ? (accessorFn as (row: TData, index: number) => unknown)(row, index)
        : readPath(row, accessorKey as string);
    const base = (row: TData, index: number): unknown => (tree.current?.fillers.has(row) ? undefined : read(row, index));
    const agg = shape.meta?.aggregation;
    // Editable columns get a leaf reader that sees edits (set by the edit overlay).
    let leafRead = base;
    const wrapped = (row: TData, index: number): unknown => {
      const model = tree.current;
      if (agg && model && (model.children.get(row)?.length ?? 0) > 0) {
        return aggregate(agg, leafDescendantsOf(model, row).map((leaf) => leafRead(leaf, 0)));
      }
      return base(row, index);
    };
    if (agg) {
      (wrapped as typeof wrapped & { [SET_LEAF_READER]?: unknown })[SET_LEAF_READER] = (fn: (row: TData, index: number) => unknown) => {
        leafRead = fn;
      };
    }
    const next: ColumnDefShape = { ...shape, id: resolveColumnId(shape), accessorFn: wrapped };
    delete next.accessorKey;
    return next;
  };
  return defs.map((def) => wrap(asShape(def)) as unknown as GridColumnDef<TData>);
}

/** The automatic tree column: indentation, expand button and the row's label. */
export function createTreeColumn<TData extends RowData>(
  getOptions: () => TreeDataCommonOptions<TData>['column'],
  header: string,
  labelOf: (row: TData) => string,
  tree: TreeRef<TData>,
  getLocale: () => GridLocale,
): GridColumnDef<TData> {
  const shape: ColumnDefShape = {
    id: TREE_COLUMN_ID,
    header,
    accessorFn: (row: TData) => labelOf(row),
    // React reads the options through a ref: building the column must not depend on them (inline treeData is new on
    // every render), only on kind, columns and header. The cell still reads them live.
    size: untrack(getOptions)?.size ?? 260,
    minSize: untrack(getOptions)?.minSize ?? 120,
    cell: (ctx: { row: GridRow<TData>; getValue: () => unknown }) =>
      renderComponent(TreeCell<TData>, { row: ctx.row, label: String(ctx.getValue() ?? ''), getOptions, tree, getLocale }),
    meta: {
      label: header,
      filterType: 'text',
      // Exports show the hierarchy with indentation.
      exportValue: (value: unknown, row: unknown) =>
        `${'    '.repeat(tree.current?.depth.get(row as TData) ?? 0)}${String(value ?? '')}`,
    },
  };
  return shape as unknown as GridColumnDef<TData>;
}
