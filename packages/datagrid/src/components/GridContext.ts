/**
 * What `<DataGrid>` gives the components inside it (React's `GridContext.tsx`, D6). React passes a fresh object each
 * render; here one object is set once and every value member is a getter, so a component reading it in its template or
 * a `$derived` stays current. Fields arrive with their feature groups (Phase 4), as React's context lists them.
 */
import { getContext, setContext } from 'svelte';
import type { FillUi } from '../features/fill/useFillHandle.svelte';
import type { RowDragUi } from '../features/rowDrag/useRowDrag.svelte';
import type { RowData } from '@tanstack/svelte-table';
import type { DataGridInstance } from '../core/useDataGrid.svelte';
import type { ClassNameSlot, DataGridProps, ExportOptions } from '../types';
import type { ColumnLayout } from './layout';
import type { GridVirtualizer } from '../features/virtual/useGridVirtualizer.svelte';
import type { CellMenuTarget } from '../features/menu/CellMenu.svelte';

/** An element the grid renders, read where React reads `ref.current`. */
export interface ElementRef<T extends HTMLElement> {
  readonly current: T | null;
}

/** An element a child component registers (React's `RefObject` passed down, e.g. the search input). */
export interface MutableElementRef<T extends HTMLElement> {
  current: T | null;
}

export interface GridUiContextValue<TData extends RowData = RowData> {
  grid: DataGridInstance<TData>;
  /** All of `<DataGrid>`'s props, including the UI-only ones `createDataGrid` doesn't take. */
  props: DataGridProps<TData>;
  rootRef: ElementRef<HTMLDivElement>;
  scrollRef: ElementRef<HTMLDivElement>;
  searchRef: MutableElementRef<HTMLInputElement>;
  /** The grid's own portal element (inside the root, so theme variables apply). */
  portal: HTMLElement | null;
  layout: ColumnLayout<TData>;
  /**
   * The virtualizers. svelte-virtual emits the same mutated object, so read what you need from it
   * (`ui.rowVirtualizer.getVirtualItems()`), never put the object itself through `$derived` (CLAUDE.md).
   */
  rowVirtualizer: GridVirtualizer;
  columnVirtualizer: GridVirtualizer;
  dynamicRowHeight: boolean;
  headerRowCount: number;
  classNames: Partial<Record<ClassNameSlot, string>>;
  rowHeight: number;
  headerHeight: number;
  isRtl: boolean;
  floatingFilters: boolean;
  /** Opens a header's filter popover. */
  filterOpenFor: string | null;
  setFilterOpenFor: (id: string | null) => void;
  autosize: (columnIds?: string[]) => void;
  /** Sizes the visible columns to fill the grid's width (an undo step). */
  sizeColumnsToFit: () => void;
  /** Focuses a grid cell (e.g. after an editor closes). */
  focusCell: (rowId: string, columnId: string) => void;
  /** Row editing: Tab moves to the next or previous editable cell of the same row. */
  moveRowEditor: (rowId: string, columnId: string, move: 'next' | 'previous') => void;
  /** The fill handle and its drag. */
  fill: FillUi;
  /** Row drag state (`rowDrag`). */
  readonly rowDrag: RowDragUi<TData>;
  onRenderError?: (error: unknown, info: { rowId: string; columnId: string }) => void;
  /** Copies the selected range (or rows, or the focused cell) as TSV; returns the text. */
  copyRange: (withHeaders?: boolean) => Promise<string>;
  /** Downloads a CSV or Excel file (`ref.exportData`). */
  exportData: (options: ExportOptions) => Promise<void>;
  /** Progress of a server-wide export (`fetchAllForExport`), or null. */
  exportProgress: { loaded: number; total?: number } | null;
  cancelExport: () => void;
  exportMenuOpen: boolean;
  setExportMenuOpen: (open: boolean) => void;
  /** Opens the keyboard shortcuts dialog (the toolbar's button). */
  openShortcuts: () => void;
  /** Opens the cell menu (`cellContextMenu`) on a cell. */
  openCellMenu: (target: CellMenuTarget) => void;
  /** Display label for a hotkey action's binding (`⌘⇧L`), or `undefined` when unbound or hotkeys are off. */
  formatHotkey: (action: string) => string | undefined;
  /** The app's `getContextMenuItems`, applied to the header and cell menus. */
  getContextMenuItems?: DataGridProps<TData>['getContextMenuItems'];
  /** The app's server loader for set-filter values (`getFilterOptions`), used when the grid's data is on a server. */
  getFilterOptions?: DataGridProps<TData>['getFilterOptions'];
}

const KEY = Symbol('dgGridUi');

export function setGridUi<TData extends RowData>(value: GridUiContextValue<TData>): void {
  setContext(KEY, value as unknown as GridUiContextValue);
}

export function useGridUi<TData extends RowData = RowData>(): GridUiContextValue<TData> {
  const ctx = getContext<GridUiContextValue | undefined>(KEY);
  if (!ctx) throw new Error('[datagrid] Grid components must be rendered inside <DataGrid>.');
  return ctx as unknown as GridUiContextValue<TData>;
}
