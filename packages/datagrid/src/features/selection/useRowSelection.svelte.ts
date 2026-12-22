/**
 * Row selection state (React's `useRowSelection`). The pure helpers live in `useRowSelection.ts`, which copied modules
 * import (D22); this file adds the stateful part and re-exports them, so callers import one module.
 */
import type { SelectionMode, SelectionState } from '../../types';
import { handler, read, type MaybeGetter } from '../../core/getter';
import { emptySelection, selectAllAcrossPages, setRowsSelected, toggleRow, type RowSelectionApi } from './useRowSelection';

export * from './useRowSelection';

export interface RowSelectionOptions {
  mode: SelectionMode;
  /** Row ids at a visible index: one id for a data row, a collapsed group's rows, nothing for an open group. */
  getRowIdsAt: (index: number) => string[];
  isSelectable: (id: string) => boolean;
  onChange?: (state: SelectionState) => void;
}

export function useRowSelection(options: MaybeGetter<RowSelectionOptions>): RowSelectionApi {
  let state = $state.raw<SelectionState>(emptySelection);
  // A ref in React: the anchor never renders anything.
  let anchor: number | null = null;

  const setState = handler((next: SelectionState) => {
    state = next;
    read(options).onChange?.(next);
  });

  const selectedSet = $derived(new Set(state.mode === 'all' ? state.excludedIds : state.selectedIds));
  const isSelected = (id: string) => (state.mode === 'all' ? !selectedSet.has(id) : selectedSet.has(id));

  const rangeIds = (from: number, to: number) => {
    const { getRowIdsAt, isSelectable } = read(options);
    const ids: string[] = [];
    for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
      for (const id of getRowIdsAt(i)) if (isSelectable(id)) ids.push(id);
    }
    return ids;
  };

  const toggle: RowSelectionApi['toggle'] = handler((id, index, shiftKey) => {
    const { mode, isSelectable } = read(options);
    if (mode === 'none' || !isSelectable(id)) return;
    if (shiftKey && mode === 'multiple' && anchor !== null && index !== undefined) {
      setState(setRowsSelected(state, rangeIds(anchor, index), true));
      return;
    }
    if (index !== undefined) anchor = index;
    setState(toggleRow(state, id, mode));
  });

  const handleRowClick: RowSelectionApi['handleRowClick'] = handler((id, index, event) => {
    const { mode, isSelectable } = read(options);
    if (mode === 'none' || !isSelectable(id)) return;
    if (event.shiftKey && mode === 'multiple' && anchor !== null) {
      setState(setRowsSelected(emptySelection, rangeIds(anchor, index), true));
      return;
    }
    anchor = index;
    if ((event.metaKey || event.ctrlKey) && mode === 'multiple') {
      setState(toggleRow(state, id, mode));
      return;
    }
    setState({ mode: 'some', selectedIds: [id] });
  });

  return {
    get state() {
      return state;
    },
    isSelected,
    handleRowClick,
    toggle,
    setRows: handler((ids, value) => setState(setRowsSelected(state, ids.filter(read(options).isSelectable), value))),
    selectAllAcrossPages: () => setState(selectAllAcrossPages()),
    clear: () => setState(emptySelection),
    setState,
    setAnchor: (index) => {
      anchor = index;
    },
  };
}
