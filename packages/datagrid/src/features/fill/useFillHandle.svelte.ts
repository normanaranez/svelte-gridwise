/**
 * React's `useFillHandle`: the fill handle on the corner of the selected range (or the focused cell), the drag that
 * fills, and its preview. Values are getters; `start` and `over` are the cell's event handlers.
 */
import { untrack } from 'svelte';
import type { RowData, SvelteTable } from '@tanstack/svelte-table';
import type { GridFeatures } from '../../core/features';
import type { EditingInternal } from '../editing/useCellEditing.svelte';
import { fillTarget, type FillBounds } from '@gridwise/core';

export interface FillUi {
  /** The cell that shows the handle, or null (fill off, nothing focused, or editing). */
  readonly corner: { rowId: string; columnId: string } | null;
  /** Whether the cell is in the block a drag would fill (outlined while dragging). */
  isPreview: (rowId: string, columnId: string) => boolean;
  readonly dragging: boolean;
  /** Mouse down on the handle. */
  start: (e: MouseEvent) => void;
  /** The pointer entered a cell while dragging. */
  over: (rowId: string, columnId: string) => void;
}

interface Drag {
  source: FillBounds;
  target: FillBounds | null;
}

const ids = (min: number, max: number, list: readonly { id: string }[] | readonly string[]) => {
  const set = new Set<string>();
  for (let i = min; i <= max; i++) {
    const item = list[i];
    if (item !== undefined) set.add(typeof item === 'string' ? item : item.id);
  }
  return set;
};

export function useFillHandle<TData extends RowData>(
  table: SvelteTable<GridFeatures, TData>,
  editing: EditingInternal<TData>,
  mode: () => boolean | 'series' | undefined,
): FillUi {
  let drag = $state.raw<Drag | null>(null);
  const on = $derived(!!mode() && editing.hasEditableColumns && !editing.active);
  // `getRangeContext` reads the table untracked (it serves actions); the handle follows the focus, the range and the rows.
  const ctx = $derived.by(() => {
    if (!on && !drag) return undefined;
    void table.getFocusedCell();
    void table.getCellSelectionBounds();
    void table.getCellSelectionColumnIndexes();
    void table.getRowModel();
    return editing.getRangeContext();
  });
  const source = $derived<FillBounds | null>(
    ctx?.bounds ??
      (ctx?.focused
        ? { minRowIndex: ctx.focused.rowIndex, maxRowIndex: ctx.focused.rowIndex, minColumnIndex: ctx.focused.columnIndex, maxColumnIndex: ctx.focused.columnIndex }
        : null),
  );
  const corner = $derived.by(() => {
    if (!on || drag || !source || !ctx) return null;
    const row = ctx.rows[source.maxRowIndex];
    const columnId = ctx.columnIds[source.maxColumnIndex];
    return row && columnId ? { rowId: row.id, columnId } : null;
  });
  const preview = $derived.by(() => {
    if (!drag?.target || !ctx) return null;
    const { source: s, target: t } = drag;
    return {
      rows: ids(t.minRowIndex, t.maxRowIndex, ctx.rows),
      columns: ids(t.minColumnIndex, t.maxColumnIndex, ctx.columnIds),
      sourceRows: ids(s.minRowIndex, s.maxRowIndex, ctx.rows),
      sourceColumns: ids(s.minColumnIndex, s.maxColumnIndex, ctx.columnIds),
    };
  });
  // Rows by id, only while dragging: a pointer over a cell needs its position.
  const rowIndex = $derived(drag && ctx ? new Map(ctx.rows.map((r, i) => [r.id, i])) : null);
  const dragging = $derived(drag !== null);

  $effect(() => {
    if (!dragging) return;
    const finish = () => {
      untrack(() => {
        const d = drag;
        const c = ctx;
        drag = null;
        if (!d?.target || !c) return;
        const filled = editing.fill(d.source, d.target, mode() === 'series');
        const first = filled && c.rows[filled.minRowIndex];
        const last = filled && c.rows[filled.maxRowIndex];
        const firstColumn = filled && c.columnIds[filled.minColumnIndex];
        const lastColumn = filled && c.columnIds[filled.maxColumnIndex];
        if (first && last && firstColumn && lastColumn) {
          table.selectCellRange({ anchorRowId: first.id, anchorColumnId: firstColumn, focusRowId: last.id, focusColumnId: lastColumn });
        }
      });
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      // Cancelled: the mouse up that follows fills nothing.
      drag = null;
    };
    document.addEventListener('mouseup', finish);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mouseup', finish);
      document.removeEventListener('keydown', onKey, true);
    };
  });

  return {
    get corner() {
      return corner;
    },
    isPreview: (rowId, columnId) =>
      !!preview && preview.rows.has(rowId) && preview.columns.has(columnId) && !(preview.sourceRows.has(rowId) && preview.sourceColumns.has(columnId)),
    get dragging() {
      return dragging;
    },
    start: (e) => {
      const s = untrack(() => (on ? source : null));
      if (e.button !== 0 || !s) return;
      // Not a range selection start, and no text selection while dragging.
      e.preventDefault();
      e.stopPropagation();
      drag = { source: s, target: null };
    },
    over: (rowId, columnId) => {
      untrack(() => {
        const d = drag;
        const r = rowIndex?.get(rowId);
        const c = ctx?.columnIds.indexOf(columnId) ?? -1;
        if (!d || r === undefined || c < 0) return;
        drag = { source: d.source, target: fillTarget(d.source, { rowIndex: r, columnIndex: c }) };
      });
    },
  };
}
