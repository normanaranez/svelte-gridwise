<!--
  The data grid component (React's `DataGrid.tsx`).

  Phase 4 builds it one feature group at a time (docs/superpowers/plans/2026-12-22-svelte-port-phases.md). Group 1 is
  the shell: model, theme, layout, virtualization, header, body, overlays, focus and column drag. Later groups add,
  where React has them: the system columns (selection 4, detail 11, row drag 12), toolbar, sidebar and menus (5),
  selection banners (4), pinned rows (13), footer totals (9), pager (14), keyboard navigation and hotkeys (16),
  editing, paste and fill (8), export (6), views (7) and the rest of the ref API. FEATURE_PARITY.md tracks each.

  @example
  <DataGrid {columns} data={rows} getRowId={(r) => r.id} />
-->
<script lang="ts" module>
  const INTERACTIVE =
    '[data-dg-detail], .dg-editor-wrap, input, select, textarea, button, a[href], [contenteditable="true"], [tabindex]:not([role="gridcell"]):not([role="grid"]):not([role="treegrid"])';
  /** A key or paste meant for the grid itself, not for a control, editor or detail panel inside it (React's). */
  function isGridTarget(target: EventTarget | null, grid: HTMLElement): boolean {
    if (!(target instanceof HTMLElement) || !grid.contains(target)) return false;
    const hit = target.closest(INTERACTIVE);
    return !hit || !grid.contains(hit);
  }
</script>

<script lang="ts" generics="TData extends RowData">
  import { flushSync, untrack } from 'svelte';
  import type { RowData } from '@tanstack/svelte-table';
  import type { ConfigChangeMeta, DataGridProps, ExportOptions, GridColumn, GridColumnDef, GridConfig, GridHotkeyAction, GridLocale, GridRow, PaginationState, SelectionState, SidebarTab } from './types';
  import type { TreeState } from './features/tree/useTreeData.svelte';
  import type { ViewsApi } from './features/persistence/views.svelte';
  import { createDataGrid } from './core/useDataGrid.svelte';
  import { isSystemColumn } from './core/columns';
  import {
    buildExportHeaderRows,
    countVisible,
    defaultTheme,
    exportCsv,
    filterSelected,
    fitWidths,
    formatValue,
    getCopyValue,
    getExportValue,
    groupInsertIndex,
    innerWidth,
    isServerNode,
    mergeBounds,
    mergeExportOptions,
    rangeToMatrix,
    resolveHotkeys,
    resolveSidebarTabs,
    resolveTheme,
    themeToCssVars,
    toTsv,
    TREE_COLUMN_ID,
    writeClipboard,
    type ExportTable,
    type NavigationKey,
    parseConfig,
    pickExportColumns,
  } from '@gridwise/core';
  import { ownElement } from './components/ownElement';
  import { setGridUi, type ElementRef, type GridUiContextValue, type MutableElementRef } from './components/GridContext';
  import type { ColumnLayout } from './components/layout';
  import Header from './components/Header/Header.svelte';
  import VirtualBody, { LOADING_MORE_ROWS } from './components/Body/VirtualBody.svelte';
  import Loading from './components/Overlay/Loading.svelte';
  import Empty from './components/Overlay/Empty.svelte';
  import ErrorState from './components/Overlay/ErrorState.svelte';
  import Announcer from './components/Announcer.svelte';
  import Toolbar from './components/Toolbar/Toolbar.svelte';
  import ShortcutsDialog from './components/Overlay/ShortcutsDialog.svelte';
  import { createSelectionColumn } from './features/selection/SelectionColumn';
  import { createExpandColumn, detailModeOf, detailToggleOf, setAllDetails, setDetail } from './features/detail/useMasterDetail';
  import FilterChips from './features/filter/FilterChips.svelte';
  import HeaderDndContext from './features/dnd/HeaderDndContext.svelte';
  import GroupPanel, { GROUP_PANEL_ID } from './features/grouping/GroupPanel.svelte';
  import FooterTotals from './features/grouping/FooterTotals.svelte';
  import SelectionSummary from './features/selection/SelectionSummary.svelte';
  import type { DropRect } from './features/dnd/columnDrag';
  import { useGridVirtualizer } from './features/virtual/useGridVirtualizer.svelte';
  import { useStickyStacks } from './features/pinnedRows/useStickyStacks.svelte';
  import { useThemeContext } from './theme/ThemeProvider';
  import type { EditingInternal } from './features/editing/useCellEditing.svelte';
  import CellMenu, { type CellMenuTarget } from './features/menu/CellMenu.svelte';
  import { getFormatForDisplay } from '@tanstack/svelte-hotkeys';
  import { useGridHotkeys } from './features/hotkeys/useGridHotkeys';
  import { useFillHandle } from './features/fill/useFillHandle.svelte';
  import { useRowDrag } from './features/rowDrag/useRowDrag.svelte';
  import PinnedRows from './features/pinnedRows/PinnedRows.svelte';
  import Pager from './features/pagination/Pager.svelte';
  import { createDragColumn } from './features/rowDrag/DragColumn';
  import RowDragPreview from './features/rowDrag/RowDragPreview.svelte';
  import { toggleGroupRow } from './features/grouping/toggleGroup';
  import ColumnsSidebar from './components/Sidebar/ColumnsSidebar.svelte';
  import { useWarnOnce } from './core/warnOnce.svelte';
  import { warnComingSoonProps } from './core/comingSoon';

  function sumSizes(cols: GridColumn<TData>[]): number {
    let s = 0;
    for (const c of cols) s += c.getSize();
    return s;
  }

  /**
   * Footer row count. In tree mode the visible rows (including folder rows and excluding collapsed ones) don't compare
   * with the data length, so count the whole filtered tree against the whole tree instead.
   */
  function footerCount(tree: TreeState<TData> | null, shown: number, total: number | undefined, locale: GridLocale): string {
    if (!tree) return locale.rowsCount(shown, total);
    const all = tree.model.all.length;
    const kept = countVisible(tree.visible);
    return kept === all ? locale.rowsCount(all, undefined) : locale.rowsCount(kept, all);
  }

  /** CSS for a size prop: numbers are pixels (React adds `px`; Svelte doesn't). */
  const cssSize = (v: number | string) => (typeof v === 'number' ? `${v}px` : v);

  // `config` is bindable (Q1): the grid writes every config it reports to `config`, so `bind:config` keeps the app's
  // value in step. What the grid *shows* is `controlledConfig`, the same prop read without the binding: it is always
  // the parent's value, never the grid's own write. Without `bind:`, Svelte keeps a write to a bindable prop locally,
  // and the grid would show a change the app never applied (React's controlled `config` + `onConfigChange` shows only
  // what the app passes back; `PublicProps.test.ts` 'controlled config').
  let { config = $bindable(), config: controlledConfig, ...props }: DataGridProps<TData> = $props();
  // Same value, same moment as `onConfigChange`; the binding first, so the app's callback already sees it bound.
  const reportConfig = (next: GridConfig, change: ConfigChangeMeta) => {
    config = next;
    props.onConfigChange?.(next, change);
  };

  const selectionMode = $derived(props.selectionMode ?? 'none');
  const checkboxSelection = $derived(props.checkboxSelection ?? selectionMode === 'multiple');
  const overscan = $derived(props.overscan ?? 8);
  const columnOverscan = $derived(props.columnOverscan ?? 2);
  const loadMoreThreshold = $derived(props.loadMoreThreshold ?? 10);
  const floatingFilters = $derived(props.floatingFilters ?? false);
  const showToolbar = $derived(props.showToolbar ?? true);
  const copyHeaders = $derived(props.copyHeaders ?? false);
  const classNames = $derived(props.classNames ?? {});
  const height = $derived(props.height ?? 480);
  const width = $derived(props.width ?? '100%');
  const isRtl = $derived(props.dir === 'rtl');
  // A spread, not `dir={...}`: Svelte 5.63 follows a `dir` attribute with `el.dir = el.dir`, which writes `dir=""` when
  // the prop is unset (React leaves the attribute out).
  const dirAttribute = $derived(props.dir ? { dir: props.dir } : {});

  const sidebarTabs = $derived(resolveSidebarTabs(props.sidebar));
  // With every tab off there is nothing to show, so there is no sidebar or toggle.
  const sidebarEnabled = $derived((props.sidebar?.enabled ?? true) && sidebarTabs.length > 0);
  // The panel shown lives here, not in the sidebar, so `openSidebar(tab)` can choose it. React's `useState` reads
  // `defaultTab` once.
  let chosenTab = $state<SidebarTab | undefined>(untrack(() => props.sidebar?.defaultTab));
  // A tab that isn't shown (an old defaultTab, or one turned off later) falls back to the first.
  const sidebarTab = $derived<SidebarTab>(chosenTab && sidebarTabs.includes(chosenTab) ? chosenTab : (sidebarTabs[0] ?? 'columns'));
  // Where focus goes when a panel opened from outside (no button strip) closes: the control that opened it.
  let sidebarOpener: HTMLElement | null = null;
  // Unfinished props and column meta fields warn once in development (src/core/comingSoon.ts).
  $effect(() => {
    warnComingSoonProps(props as DataGridProps<RowData>);
  });
  useWarnOnce(
    () => props.toolbarControls?.sidebarToggle !== undefined,
    '[svelte-gridwise] toolbarControls.sidebarToggle is deprecated and does nothing: the sidebar has its own buttons. Use ref.openSidebar() for your own control.',
  );

  /* ------------------------------ grid model ----------------------------- */

  // Tree data uses row expansion itself, so it takes precedence over master-detail. A boolean, so a new `treeData` or
  // `renderDetail` value (inline props are new on every parent update) doesn't rebuild the system columns: new column
  // objects would re-create every cell.
  const detailColumnOn = $derived(!!props.renderDetail && !props.treeData);
  const dragColumnOn = $derived(!!props.rowDrag);
  // React builds them here, in this order.
  const systemColumns = $derived.by<GridColumnDef<TData>[]>(() => {
    const cols: GridColumnDef<TData>[] = [];
    if (dragColumnOn) cols.push(createDragColumn<TData>());
    // Tree data uses row expansion itself, so it takes precedence over master-detail (detailColumnOn).
    if (detailColumnOn) cols.push(createExpandColumn<TData>());
    if (checkboxSelection && selectionMode !== 'none') cols.push(createSelectionColumn<TData>());
    return cols;
  });

  const themeCtx = useThemeContext();
  // The provider's density is what a grid starts with; its own `initialConfig`, a saved layout and the user come first.
  const initialConfig = $derived(themeCtx.density ? { density: themeCtx.density, ...props.initialConfig } : props.initialConfig);

  const grid = createDataGrid<TData>(() => ({
    ...props,
    ...(initialConfig ? { initialConfig } : {}),
    ...(controlledConfig ? { config: controlledConfig } : {}),
    onConfigChange: reportConfig,
    selectionMode,
    systemColumns,
  }));
  const table = grid.table;

  /* -------------------------------- theme -------------------------------- */

  const theme = $derived(resolveTheme(props.theme ?? themeCtx.theme, defaultTheme));
  const colorMode = $derived(props.colorMode ?? themeCtx.colorMode ?? 'light');
  const density = $derived(grid.config.density);
  const cssVars = $derived(themeToCssVars(theme, colorMode, density));
  const rowHeight = $derived(props.rowHeight ?? theme.density[density].rowHeight);
  const headerHeight = $derived(theme.density[density].headerHeight);
  const rootStyle = $derived(
    [
      ...Object.entries(cssVars).map(([k, v]) => `${k}: ${v}`),
      `height: ${cssSize(height)}`,
      `width: ${cssSize(width)}`,
      // border-box: the root has a border, and an app without a CSS reset would make '100%' overflow by 2px.
      'box-sizing: border-box',
    ].join('; '),
  );

  /* -------------------------------- layout ------------------------------- */

  let rootEl = $state<HTMLDivElement | null>(null);
  let scrollEl = $state<HTMLDivElement | null>(null);
  let searchEl = $state<HTMLInputElement | null>(null);
  let portalEl = $state<HTMLElement | null>(null);
  const rootRef: ElementRef<HTMLDivElement> = {
    get current() {
      return rootEl;
    },
  };
  const scrollRef: ElementRef<HTMLDivElement> = {
    get current() {
      return scrollEl;
    },
  };
  // GlobalSearch registers its input here (React's `ref={searchRef}`); the `/` shortcut focuses it (group 16).
  const searchRef: MutableElementRef<HTMLInputElement> = {
    get current() {
      return searchEl;
    },
    set current(el) {
      searchEl = el;
    },
  };

  const start = $derived(table.getStartVisibleLeafColumns());
  const center = $derived(table.getCenterVisibleLeafColumns());
  const end = $derived(table.getEndVisibleLeafColumns());
  const startWidth = $derived(sumSizes(start));
  const centerWidth = $derived(sumSizes(center));
  const endWidth = $derived(sumSizes(end));
  const centerSizes = $derived(center.map((c) => c.getSize()));

  const headerLevels = $derived(table.getHeaderGroups().length);
  const headerRowCount = $derived(headerLevels + (floatingFilters ? 1 : 0));
  const rows = $derived(grid.rows);
  const data = $derived(grid.data);
  const loadingMore = $derived(data.isServer && data.hasNextPage && rows.length > 0 && data.isFetching);
  const rowCount = $derived(rows.length + (loadingMore ? LOADING_MORE_ROWS : 0));

  const pinnedTopCount = $derived(props.pinnedTopRows?.length ?? 0);
  const pinnedBottomCount = $derived(props.pinnedBottomRows?.length ?? 0);
  const stacks = useStickyStacks(scrollRef, () => [pinnedTopCount, pinnedBottomCount, !!props.showFooterTotals, headerRowCount]);
  const dynamicRowHeight = $derived(!!props.dynamicRowHeight || !!props.renderDetail);

  const virtual = useGridVirtualizer(() => ({
    scrollRef,
    rowCount,
    rowHeight,
    getRowKey: (i) => grid.rows[i]?.id ?? `__skeleton_${i}`,
    dynamicRowHeight,
    overscan,
    centerColumnSizes: centerSizes,
    startPinnedWidth: startWidth,
    endPinnedWidth: endWidth,
    columnOverscan,
    isRtl,
    headerHeight: headerHeight * headerRowCount,
    // Row offsets start below the top stack, so a row aligned to the bottom must clear both stacks: the top one pushes
    // it down, the bottom one covers it.
    footerHeight: stacks.top + stacks.bottom,
  }));

  const virtualColumns = $derived(virtual.columnVirtualizer.getVirtualItems());
  const layout: ColumnLayout<TData> = $derived.by(() => {
    const first = virtualColumns[0]?.index ?? 0;
    const last = virtualColumns[virtualColumns.length - 1]?.index ?? center.length - 1;
    const visibleCenter = center.slice(first, last + 1);
    let offset = 0;
    for (let i = 0; i < first; i++) offset += center[i]?.getSize() ?? 0;
    const displayColumns = [...start, ...center, ...end];
    return {
      start,
      center,
      end,
      startWidth,
      centerWidth,
      endWidth,
      totalWidth: startWidth + centerWidth + endWidth,
      visibleCenter,
      centerOffset: offset,
      centerRange: [offset, offset + sumSizes(visibleCenter)],
      displayColumns,
      ariaColIndex: new Map(displayColumns.map((c, i) => [c.id, i + 1])),
    };
  });

  /* --------------------------- keyboard & focus -------------------------- */

  let keyboardNav = false;
  const focused = $derived(table.getFocusedCell());
  const focusedKey = $derived(focused ? `${focused.row.id}::${focused.column.id}` : null);
  const navColumns = $derived(layout.displayColumns.filter((c) => !isSystemColumn(c.id)));

  /**
   * Data rows in display order: a collapsed group stands for every row inside it, and group rows and server
   * placeholder rows are left out (they aren't data).
   */
  const dataRowsInOrder = () =>
    table.getRowModel().rows.flatMap((r) => {
      if (isServerNode(r.original)) return [];
      if (!grid.isGroupRow(r)) return [r];
      if (r.getIsExpanded()) return [];
      return r.getLeafRows().filter((l) => !l.getIsGrouped() && !isServerNode(l.original));
    });

  /* ------------------------------ clipboard ------------------------------ */

  // Copies the range (more than one cell), or else the selected rows, or else the focused cell. Reads everything at
  // call time, as React's callback sees its last render.
  const copyRange = async (withHeaders: boolean = untrack(() => copyHeaders)): Promise<string> => {
    const text = untrack(() => {
      const bounds = mergeBounds(table.getCellSelectionBounds());
      const indexes = table.getCellSelectionColumnIndexes();
      const byIndex: string[] = [];
      for (const [id, i] of Object.entries(indexes)) byIndex[i] = id;
      const modelRows = table.getRowModel().rows;
      if (bounds && table.getSelectedCellCount() > 1) {
        const cols: number[] = [];
        for (let c = bounds.minColumnIndex; c <= bounds.maxColumnIndex; c++) {
          const id = byIndex[c];
          if (id && !isSystemColumn(id)) cols.push(c);
        }
        const matrix = rangeToMatrix(
          { ...bounds, minColumnIndex: 0, maxColumnIndex: cols.length - 1 },
          (r, ci) => {
            const row = modelRows[r];
            const id = byIndex[cols[ci] as number] as string;
            return row ? getCopyValue(row.getValue(id), row.original, grid.getColumnInfo(id)?.meta) : '';
          },
          withHeaders ? (ci) => grid.getLabel(byIndex[cols[ci] as number] as string) : undefined,
        );
        return toTsv(matrix);
      }
      const selected = dataRowsInOrder().filter((r) => grid.selection.isSelected(r.id));
      if (selected.length) {
        const cols = navColumns.filter((c) => c.columnDef.meta?.exportable !== false);
        const matrix: unknown[][] = selected.map((row) => cols.map((c) => getCopyValue(row.getValue(c.id), row.original, c.columnDef.meta)));
        if (withHeaders) matrix.unshift(cols.map((c) => grid.getLabel(c.id)));
        return toTsv(matrix);
      }
      const f = table.getFocusedCell();
      return f ? toTsv([[getCopyValue(f.getValue(), f.row.original, f.column.columnDef.meta)]]) : '';
    });
    if (text) await writeClipboard(text);
    return text;
  };

  // A cell the keyboard moved to: scroll it into view and put DOM focus on it in the next frame.
  $effect(() => {
    const key = focusedKey;
    if (!key) return;
    return untrack(() => {
      const cell = table.getFocusedCell();
      if (!cell || !keyboardNav) return;
      keyboardNav = false;
      const rowIndex = grid.rows.findIndex((r) => r.id === cell.row.id);
      if (rowIndex >= 0) virtual.rowVirtualizer.scrollToIndex(rowIndex, { align: 'auto' });
      const centerIndex = center.findIndex((c) => c.id === cell.column.id);
      if (centerIndex >= 0) virtual.columnVirtualizer.scrollToIndex(centerIndex, { align: 'auto' });
      const id = requestAnimationFrame(() => {
        // An open editor keeps focus; the cell gets it back when the editor closes.
        if (grid.editing.active) return;
        const el = ownElement(
          scrollEl,
          `[data-row-id="${CSS.escape(cell.row.id)}"] [data-col-id="${CSS.escape(cell.column.id)}"]`,
        );
        el?.focus({ preventScroll: true });
      });
      return () => cancelAnimationFrame(id);
    });
  });

  /** Focuses a cell. When its row is gone by then (filtered out by an edit), the row now at `fallbackIndex` gets it. */
  const focusCell = (rowId: string, columnId: string, fallbackIndex?: number) => {
    keyboardNav = true;
    table.setFocusedCell(rowId, columnId);
    requestAnimationFrame(() => {
      // An editor opened since (Tab, double-click): it keeps focus.
      if (grid.editing.active) return;
      let id = rowId;
      const latest = grid.rows;
      if (fallbackIndex !== undefined && latest.length && !latest.some((r) => r.id === rowId)) {
        id = (latest[Math.min(fallbackIndex, latest.length - 1)] as (typeof latest)[number]).id;
        table.setFocusedCell(id, columnId);
      }
      const el = ownElement(
        scrollEl,
        `[data-row-id="${CSS.escape(id)}"] [role="gridcell"][data-col-id="${CSS.escape(columnId)}"]`,
      );
      el?.focus({ preventScroll: true });
    });
  };

  // A new page: start at its top, and keep keyboard focus on a row that is on screen. Whether the grid had focus is read
  // before the DOM updates (React reads it during render): by the time the after-effect runs, the focused row has left
  // the DOM and taken focus with it.
  const pageKey = $derived(grid.pagination ? `${grid.pagination.pageIndex}:${grid.pagination.pageSize}` : '');
  let lastPageKey = untrack(() => pageKey);
  let gridHadFocus = false;
  $effect.pre(() => {
    const key = pageKey;
    untrack(() => {
      if (key !== lastPageKey) gridHadFocus = !!scrollEl?.contains(document.activeElement);
    });
  });
  $effect(() => {
    const key = pageKey;
    untrack(() => {
      if (key === lastPageKey) return;
      lastPageKey = key;
      if (scrollEl) scrollEl.scrollTop = 0;
      const cell = table.getFocusedCell();
      const first = rows[0];
      if (cell && first && gridHadFocus) focusCell(first.id, cell.column.id, 0);
    });
  });

  /** Header drop: reorders (the group panel's drop target arrives with grouping, group 9). */
  const groupPanelOn = $derived(!!props.showGroupPanel && grid.groupingEnabled);
  const onHeaderDrop = (activeId: string, overId: string, dropRect?: DropRect | null) => {
    if (overId === GROUP_PANEL_ID) {
      const grouping = grid.config.grouping ?? [];
      const isLeaf = (grid.columnIndex.get(activeId)?.children.length ?? 0) === 0;
      if (!isLeaf || grouping.includes(activeId)) return false;
      // This grid's panel comes before any nested grid's in the DOM; its chips are its direct children.
      const panel = rootEl?.querySelector('[data-dg-group-panel]');
      const chips = [...(panel?.querySelectorAll(':scope > [data-dg-group-chip]') ?? [])].map((c) => c.getBoundingClientRect());
      const at = dropRect ? groupInsertIndex(chips, { x: dropRect.left + dropRect.width / 2, y: dropRect.top + dropRect.height / 2 }, isRtl) : grouping.length;
      grid.actions.setGrouping([...grouping.slice(0, at), activeId, ...grouping.slice(at)]);
      return true;
    }
    return grid.actions.moveColumn(activeId, overId);
  };

  let filterOpenFor = $state<string | null>(null);

  /* ------------------------------- autosize ------------------------------ */

  // Called from handlers and the ref only; `untrack` keeps a caller's effect from subscribing to every column size.
  const autosize = (columnIds?: string[]) =>
    untrack(() => {
      const root = scrollEl;
      if (!root) return;
      const ids = columnIds ?? navColumns.map((c) => c.id);
      const sizes: Record<string, number> = {};
      for (const id of ids) {
        const col = table.getColumn(id);
        if (!col || isSystemColumn(id) || col.columnDef.meta?.resizable === false) continue;
        const selector = `[data-col-id="${CSS.escape(id)}"]`;
        let max = 0;
        root.querySelectorAll<HTMLElement>(`.dg-cell${selector} > .dg-cell-content`).forEach((el) => {
          max = Math.max(max, el.scrollWidth);
        });
        const header = root.querySelector<HTMLElement>(`[role="columnheader"]${selector}`);
        if (header) {
          const label = header.firstElementChild?.nextElementSibling ?? header.firstElementChild;
          max = Math.max(max, (label as HTMLElement | null)?.scrollWidth ?? 0, 0) + 48;
        }
        const padding = theme.density[density].cellPaddingX * 2 + 4;
        const min = col.columnDef.minSize ?? 48;
        const maxSize = col.columnDef.maxSize ?? 1000;
        sizes[id] = Math.round(Math.min(maxSize, Math.max(min, max + padding)));
      }
      if (Object.keys(sizes).length) grid.actions.setColumnSizes(sizes);
    });

  /* ---------------------------- size to fit ----------------------------- */

  // `record` adds an undo step (menu, ref); automatic fits (`fitColumns`) don't. Untracked like `autosize`: the
  // fitColumns effect must not re-run because the sizes it just wrote changed.
  const fitToWidth = (record: boolean) =>
    untrack(() => {
      const width = scrollEl ? innerWidth(scrollEl) : 0;
      if (!width) return;
      let available = width;
      const fit: { id: string; size: number; minSize?: number; maxSize?: number }[] = [];
      for (const col of table.getVisibleLeafColumns()) {
        const meta = col.columnDef.meta;
        if (isSystemColumn(col.id) || meta?.fit === false || meta?.resizable === false) available -= col.getSize();
        else fit.push({ id: col.id, size: col.getSize(), minSize: col.columnDef.minSize, maxSize: col.columnDef.maxSize });
      }
      const changed: Record<string, number> = {};
      for (const [id, size] of Object.entries(fitWidths(fit, available))) {
        if (size !== table.getColumn(id)?.getSize()) changed[id] = size;
      }
      const columnIds = Object.keys(changed);
      if (!columnIds.length) return;
      if (record) grid.actions.setColumnSizes(changed);
      else {
        grid.configApi.update((c) => ({ ...c, columnSizing: { ...c.columnSizing, ...changed } }), { type: 'resize', columnIds }, { history: false });
      }
    });

  const visibleLeafKey = $derived(
    table
      .getVisibleLeafColumns()
      .map((c) => c.id)
      .join('\u0000'),
  );
  // Fit once the stored layout is read, then again when the grid's width or the visible columns change.
  $effect(() => {
    const el = scrollEl;
    const on = !!props.fitColumns;
    const hydrated = grid.configApi.hydrated;
    void visibleLeafKey;
    if (!on || !hydrated || !el) return;
    fitToWidth(false);
    let last = innerWidth(el);
    const observer = new ResizeObserver(() => {
      const width = innerWidth(el);
      if (width === last) return;
      last = width;
      fitToWidth(false);
    });
    observer.observe(el);
    return () => observer.disconnect();
  });

  /* ------------------------- apply default view -------------------------- */
  // Once the stored layout has loaded (the views may load later; this re-runs until they do), the default view applies
  // unless one is already active. It applies once; until then a default picked with no view active applies at once,
  // as React's effect (re-run on every views change) does.
  let defaultApplied = false;
  $effect(() => {
    if (defaultApplied || !grid.configApi.hydrated) return;
    const { defaultViewId, activeViewId } = grid.views.state;
    if (defaultViewId && !activeViewId) {
      defaultApplied = true;
      grid.views.apply(defaultViewId);
    }
  });

  /* ------------------------------ ref API -------------------------------- */
  // Used through `bind:this` (D-mapping). The rest of `DataGridRef` arrives with its feature groups.

  // Function declarations, not `const x: DataGridRef<TData>['x']`: svelte2tsx renames TData to TData_1 inside export
  // annotations, which leaves an unbound name in the shipped declaration (buildOutput.test.ts). Each signature
  // matches its `DataGridRef` member; DataGridRefExports.test.ts pins that.
  export function getConfig(): GridConfig {
    return grid.config;
  }
  export function setConfig(config: Partial<GridConfig>): void {
    grid.configApi.setConfig(config, 'api');
  }
  export function resetConfig(): void {
    grid.configApi.reset();
  }
  // React's `liveViews` (D35): the fields read the grid's live views, and each action commits at once, so a ref call
  // right after it (`exportData`, `scrollToRow`) sees the new rows. TanStack takes new state in an effect, hence the
  // flush; inside an app's own effect Svelte forbids flushing, and that effect's batch commits it anyway.
  const commitNow = <A extends unknown[]>(fn: (...args: A) => void) => (...args: A) => {
    if ($effect.tracking()) fn(...args);
    else flushSync(() => fn(...args));
  };
  export const views: ViewsApi = {
    get state() {
      return grid.views.state;
    },
    get activeView() {
      return grid.views.activeView;
    },
    get modified() {
      return grid.views.modified;
    },
    apply: commitNow((id: string) => grid.views.apply(id)),
    saveAsNew: commitNow((name: string) => grid.views.saveAsNew(name)),
    saveActive: commitNow(() => grid.views.saveActive()),
    rename: commitNow((id: string, name: string) => grid.views.rename(id, name)),
    duplicate: commitNow((id: string) => grid.views.duplicate(id)),
    remove: commitNow((id: string) => grid.views.remove(id)),
    setDefault: commitNow((id: string | null) => grid.views.setDefault(id)),
    clearActive: commitNow(() => grid.views.clearActive()),
  };
  export function exportConfig(): string {
    return JSON.stringify(grid.config, null, 2);
  }
  export function importConfig(json: string): void {
    const parsed = parseConfig(json);
    if (parsed && typeof parsed === 'object') grid.configApi.setConfig(parsed as Record<string, never>, 'import');
  }
  export function undo(): void {
    grid.history.undo();
  }
  export function redo(): void {
    grid.history.redo();
  }
  export function canUndo(): boolean {
    return editing.canUndoNow();
  }
  export function canRedo(): boolean {
    return editing.canRedoNow();
  }
  export function getSelectedRows(): TData[] {
    return grid.selection.selectedRows();
  }
  export function getSelectionState(): SelectionState {
    return grid.selection.state;
  }
  export function clearSelection(): void {
    grid.selection.clear();
  }
  export function selectAll(options?: { acrossPages?: boolean }): void {
    if (options?.acrossPages) grid.selection.selectAllAcrossPages();
    else grid.selection.setRows(untrack(() => grid.allRowIds), true);
  }
  /** Takes no arguments, so it works as a click handler (`onclick={grid.copySelection}`) without copying headers. */
  export function copySelection(): Promise<string> {
    return copyRange();
  }
  export function exportData(options: ExportOptions): Promise<void> {
    return runExport(options);
  }
  export function setSearch(text: string): void {
    grid.actions.setGlobalFilter(text);
  }
  export function autosizeColumns(columnIds?: string[]): void {
    autosize(columnIds);
  }
  export function sizeColumnsToFit(): void {
    fitToWidth(true);
  }
  export function expandAll(): void {
    if (grid.tree) grid.tree.expandAll();
    else if (grid.grouped) table.toggleAllRowsExpanded(true);
    else if (props.renderDetail) setAllDetails(table, true, detailModeOf(props), detailToggleOf(props));
  }
  export function collapseAll(): void {
    if (grid.tree) grid.tree.collapseAll();
    else if (grid.grouped) table.toggleAllRowsExpanded(false);
    else if (props.renderDetail) setAllDetails(table, false, detailModeOf(props), detailToggleOf(props));
  }
  export function setDetailExpanded(rowId: string, expanded: boolean): void {
    const row = grid.table.getCoreRowModel().rowsById[rowId];
    if (row && props.renderDetail && !grid.tree) setDetail(table, row, expanded, detailModeOf(props), detailToggleOf(props));
  }
  export function startEditing(rowId: string, columnId: string): void {
    const row = grid.table.getPrePaginatedRowModel().rowsById[rowId];
    if (!row || !editing.isEditable(row, columnId)) return;
    table.setFocusedCell(rowId, columnId);
    editing.start(rowId, columnId);
  }
  export function stopEditing(options?: { cancel?: boolean }): void {
    editing.stop(options);
  }
  export function openSidebar(tab?: SidebarTab): void {
    if (!untrack(() => sidebarEnabled)) return;
    sidebarOpener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (tab) chosenTab = tab;
    grid.actions.toggleSidebar(true);
  }
  export function closeSidebar(): void {
    grid.actions.toggleSidebar(false);
  }
  export function scrollToRow(index: number): void {
    virtual.rowVirtualizer.scrollToIndex(index, { align: 'start' });
  }
  export function setPagination(next: Partial<PaginationState>): void {
    grid.pagination?.setPagination(next);
  }
  export function refresh(): void {
    grid.data.refresh();
  }
  export function focus(): void {
    scrollEl?.focus();
  }
  // Commits at once, as the views actions do, so an app reading the page right after the call sees the dialog.
  export function openShortcuts(): void {
    commitNow(() => (shortcutsOpen = true))();
  }

  /* ------------------------------- hotkeys ------------------------------- */

  let shortcutsOpen = $state(false);

  // React's `formatHotkey`: the provider's platform and keyboard layout (getFormatForDisplay must run during init).
  const format = getFormatForDisplay();
  const bindings = $derived(resolveHotkeys(props.hotkeys));
  const formatHotkey = (action: string): string | undefined => {
    const k = bindings[action as keyof typeof bindings];
    return k && props.hotkeys?.enabled !== false ? format(k as Parameters<typeof format>[0]) : undefined;
  };

  /* ------------------------------- editing ------------------------------- */

  const editing = grid.editing as EditingInternal<TData>;
  let announcer = $state<Announcer | null>(null);

  /** The next or previous editable cell in display order, wrapping across rows; null at the grid's ends. */
  const nextEditable = (rowId: string, columnId: string, dir: 1 | -1, sameRow: boolean) => {
    const rs = rows;
    const cs = navColumns;
    let r = rs.findIndex((x) => x.id === rowId);
    let c = cs.findIndex((x) => x.id === columnId);
    if (r < 0 || c < 0) return null;
    for (let guard = 0; guard < rs.length * cs.length; guard++) {
      c += dir;
      if (c < 0 || c >= cs.length) {
        if (sameRow) return null;
        r += dir;
        if (r < 0 || r >= rs.length) return null;
        c = dir > 0 ? 0 : cs.length - 1;
      }
      const row = rs[r];
      const col = cs[c];
      if (row && col && editing.isEditable(row, col.id) && editing.editorOf(col.id) !== 'checkbox') return { rowId: row.id, columnId: col.id };
    }
    return null;
  };

  // After a commit closes an editor: move focus as Enter (down/up) or Tab (next/previous editable cell) would. The
  // handler reads rows when it runs; the editing hook calls it with the rows React's closure would hold (the commit's
  // result is applied after the move is decided), as Vue's port found.
  $effect(() => {
    editing.setAnnouncer((text) => announcer?.announce(text));
    editing.setMoveHandler((move, from) => {
      if (move === 'none') {
        // Closed from code (stopEditing) while the editor had focus: keep the user's place. A blur to elsewhere
        // leaves focus where the user put it.
        if (scrollEl?.contains(document.activeElement)) {
          focusCell(from.rowId, from.columnId, Math.max(0, rows.findIndex((x) => x.id === from.rowId)));
        }
        return;
      }
      if (move === 'down' || move === 'up') {
        const rs = rows;
        const i = rs.findIndex((x) => x.id === from.rowId);
        const target = rs[i + (move === 'down' ? 1 : -1)];
        focusCell(target && !isServerNode(target.original) ? target.id : from.rowId, from.columnId);
        return;
      }
      const next = nextEditable(from.rowId, from.columnId, move === 'next' ? 1 : -1, false);
      if (!next) {
        focusCell(from.rowId, from.columnId);
        return;
      }
      keyboardNav = true;
      table.setFocusedCell(next.rowId, next.columnId);
      editing.start(next.rowId, next.columnId);
    });
    return () => {
      editing.setMoveHandler(null);
      editing.setAnnouncer(null);
    };
  });

  const moveRowEditor = (rowId: string, columnId: string, move: 'next' | 'previous') => {
    const next = nextEditable(rowId, columnId, move === 'next' ? 1 : -1, true);
    if (!next) return;
    table.setFocusedCell(next.rowId, next.columnId);
    editing.start(next.rowId, next.columnId);
  };

  // Typing a printable character on an editable cell starts editing with it. Capture phase, so it runs before the
  // grid's shortcuts (a key bound to a shortcut still types into the cell).
  $effect(() => {
    const el = scrollEl;
    if (!el || !editing.hasEditableColumns) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.length !== 1 || e.key === ' ' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      // Only keys aimed at the grid or a cell: an open editor, detail panels and header controls keep theirs.
      if (!isGridTarget(e.target, el) || editing.active) return;
      const f = table.getFocusedCell();
      if (!f || !editing.isEditable(f.row, f.column.id)) return;
      const editor = editing.editorOf(f.column.id);
      if (editor === 'checkbox') return;
      e.preventDefault();
      e.stopPropagation();
      editing.start(f.row.id, f.column.id, editor === 'select' ? undefined : e.key);
    };
    el.addEventListener('keydown', onKeyDown, true);
    return () => el.removeEventListener('keydown', onKeyDown, true);
  });

  // Paste uses the browser's own paste event (Mod+V, Edit menu, context menu), so it needs no clipboard permission.
  // Its binding can only be turned off.
  const pasteBinding = $derived(props.hotkeys?.bindings?.paste);
  const pasteEnabled = $derived(props.hotkeys?.enabled !== false && pasteBinding !== null);
  useWarnOnce(
    () => pasteBinding !== undefined && pasteBinding !== null && pasteBinding !== 'Mod+V',
    "[svelte-gridwise] hotkeys.bindings.paste can only be null (paste off). Paste follows the browser's paste shortcut.",
  );
  $effect(() => {
    const el = scrollEl;
    if (!el || !editing.hasEditableColumns || !pasteEnabled) return;
    const onPaste = (e: ClipboardEvent) => {
      if (!isGridTarget(e.target, el) || editing.active) return;
      const text = e.clipboardData?.getData('text/plain');
      if (!text) return;
      e.preventDefault();
      editing.paste(text);
    };
    el.addEventListener('paste', onPaste);
    return () => el.removeEventListener('paste', onPaste);
  });

  const fill = useFillHandle(table, editing, () => props.fillHandle);
  // Stable, so the grips don't re-run when the drag arguments are rebuilt.
  const isDroppable = (row: GridRow<TData>) => !grid.isGroupRow(row) && !isServerNode(row.original) && !grid.tree?.model.fillers.has(row.original);
  const rowDrag = useRowDrag<TData>(() => {
    const labelColumn = navColumns[0];
    const code = grid.locale.code;
    return {
      enabled: !!props.rowDrag,
      // Sorted or grouped, the screen order isn't the data order: a drop position would mean nothing.
      disabled: grid.config.sorting.length > 0 || grid.grouped,
      tree: !!grid.tree,
      rows,
      isDroppable,
      scrollRef,
      // Read when a keyboard move scrolls, not here: the virtualizer store emits on every scroll event.
      get rowVirtualizer() {
        return virtual.rowVirtualizer;
      },
      onRowDrop: props.onRowDrop,
      canDropRow: props.canDropRow,
      announce: (text) => announcer?.announce(text),
      labelOf: (row) => (labelColumn ? formatValue(row.getValue(labelColumn.id), row.original, labelColumn.columnDef.meta, code) || row.id : row.id),
      locale: grid.locale,
      refocus: (rowId) =>
        requestAnimationFrame(() => {
          ownElement(scrollEl, `[data-row-id="${CSS.escape(rowId)}"] [data-dg-drag-handle]`)?.focus();
        }),
    };
  });
  const fillDown = () => {
    const filled = editing.fillDown();
    const c = filled && editing.getRangeContext();
    const first = c && filled && c.rows[filled.minRowIndex];
    const last = c && filled && c.rows[filled.maxRowIndex];
    const firstColumn = c && filled && c.columnIds[filled.minColumnIndex];
    const lastColumn = c && filled && c.columnIds[filled.maxColumnIndex];
    if (first && last && firstColumn && lastColumn) {
      table.selectCellRange({ anchorRowId: first.id, anchorColumnId: firstColumn, focusRowId: last.id, focusColumnId: lastColumn });
    }
  };

  /* ----------------------------- navigation ------------------------------ */

  const navigate = (key: NavigationKey, extend: boolean) => {
    keyboardNav = true;
    const swap = (d: 'left' | 'right') => (isRtl ? (d === 'left' ? 'right' : 'left') : d);
    const focusedNow = table.getFocusedCell();
    if (key === 'activate' || key === 'edit' || key === 'editEmpty' || key === 'escape') {
      if (!focusedNow) return;
      // F2 on a header renames its column (HeaderCell), so it must not edit the cell focused before.
      if (key === 'edit' && props.columnRenaming && document.activeElement?.closest('[role="columnheader"]')) return;
      const { row, column } = focusedNow;
      if (key === 'activate' && grid.isGroupRow(row)) {
        toggleGroupRow(row);
        return;
      }
      if (key === 'escape') {
        editing.clearError(row.id, column.id);
        return;
      }
      // Backspace with a multi-cell range clears it (Macs have no Delete key).
      if (key === 'editEmpty' && table.getSelectedCellCount() > 1) {
        editing.clear();
        return;
      }
      if (!editing.isEditable(row, column.id)) return;
      if (editing.editorOf(column.id) === 'checkbox') {
        if (key === 'activate') editing.toggle(row.id, column.id);
        return;
      }
      editing.start(row.id, column.id, key === 'editEmpty' ? '' : undefined);
      return;
    }
    // Grouped rows: on a group row (any column) → expands and ← collapses or goes to the parent group;
    // ← on a data row's first column focuses its group row.
    if (grid.grouped && !extend && focusedNow && (key === 'left' || key === 'right')) {
      const row = focusedNow.row;
      const forward = key === 'right';
      const parent = row.getParentRow();
      if (grid.isGroupRow(row)) {
        if (forward !== row.getIsExpanded()) {
          toggleGroupRow(row, forward);
          return;
        }
        if (!forward && parent) {
          table.setFocusedCell(parent.id, focusedNow.column.id);
          return;
        }
        if (!forward) return;
      } else if (!forward && parent && grid.isGroupRow(parent) && focusedNow.column.id === navColumns[0]?.id) {
        table.setFocusedCell(parent.id, focusedNow.column.id);
        return;
      }
    }
    if (key === 'up' || key === 'down' || key === 'left' || key === 'right') {
      const dir = key === 'left' || key === 'right' ? swap(key) : key;
      // Tree data: on the tree column, → expands and ← collapses (or goes to the parent).
      const focused = table.getFocusedCell();
      if (!extend && focused && focused.column.id === TREE_COLUMN_ID && (key === 'left' || key === 'right')) {
        const row = focused.row;
        const forward = key === 'right';
        if (forward && row.getCanExpand() && !row.getIsExpanded()) {
          row.toggleExpanded(true);
          return;
        }
        if (!forward && row.getCanExpand() && row.getIsExpanded()) {
          row.toggleExpanded(false);
          return;
        }
        const parent = row.getParentRow();
        if (!forward && parent) {
          table.setFocusedCell(parent.id, TREE_COLUMN_ID);
          return;
        }
      }
      if (!table.getFocusedCell()) {
        const r = rows[0];
        const c = navColumns[0];
        if (r && c) table.setFocusedCell(r.id, c.id);
        return;
      }
      if (extend) table.extendCellSelection(dir);
      else table.moveCellSelection(dir);
      return;
    }
    const cur = table.getFocusedCell();
    const rs = rows;
    const cs = navColumns;
    const rowIndex = cur ? rs.findIndex((r) => r.id === cur.row.id) : 0;
    const colId = cur?.column.id ?? cs[0]?.id;
    const page = Math.max(1, Math.floor((scrollEl?.clientHeight ?? 400) / rowHeight) - headerRowCount);
    let r = rowIndex;
    let c = colId;
    if (key === 'home') c = cs[0]?.id;
    else if (key === 'end') c = cs[cs.length - 1]?.id;
    else if (key === 'pageUp') r = Math.max(0, rowIndex - page);
    else if (key === 'pageDown') r = Math.min(rs.length - 1, rowIndex + page);
    else if (key === 'gridStart') {
      r = 0;
      c = cs[0]?.id;
    } else if (key === 'gridEnd') {
      r = rs.length - 1;
      c = cs[cs.length - 1]?.id;
    }
    const row = rs[r];
    if (row && c) table.setFocusedCell(row.id, c);
  };

  /** Column the keyboard is on: the focused header or the focused cell. */
  const getFocusedColumnId = (): string | null => {
    const active = document.activeElement as HTMLElement | null;
    const header = active?.closest<HTMLElement>('[role="columnheader"][data-col-id]');
    if (header && rootEl?.contains(header)) return header.dataset.colId ?? null;
    return table.getFocusedCell()?.column.id ?? null;
  };
  const alignFocused = (align: 'left' | 'center' | 'right') => {
    const id = getFocusedColumnId();
    if (!id) return;
    const isHeader = !!(document.activeElement as HTMLElement | null)?.closest('[role="columnheader"]');
    const isGroup = (grid.columnIndex.get(id)?.children.length ?? 0) > 0;
    grid.actions.setAlign(id, isHeader && isGroup ? 'header' : 'cell', align);
  };

  // Which actions exist only changes with these flags, so the hotkey definitions re-register only then; each
  // callback reads the latest handler when it runs.
  const editable = $derived(editing.hasEditableColumns);
  const fillOn = $derived(editable && !!props.fillHandle);
  const actions: Partial<Record<GridHotkeyAction, () => void>> = {
    copy: () => void copySelection(),
    clearCells: () => editing.clear(),
    fillDown,
    selectAll: () => table.selectAllCells(),
    toggleRowSelection: () => {
      const f = table.getFocusedCell();
      if (!f) return;
      // Space on an editable checkbox cell flips the value instead.
      if (editing.isEditable(f.row, f.column.id) && editing.editorOf(f.column.id) === 'checkbox') {
        editing.toggle(f.row.id, f.column.id);
        return;
      }
      grid.selection.toggle(f.row.id, rows.findIndex((r) => r.id === f.row.id));
    },
    focusSearch: () => searchRef.current?.focus(),
    openFilter: () => {
      const id = getFocusedColumnId();
      if (id) filterOpenFor = id;
    },
    alignLeft: () => alignFocused('left'),
    alignCenter: () => alignFocused('center'),
    alignRight: () => alignFocused('right'),
    cyclePin: () => {
      const id = getFocusedColumnId();
      if (id) grid.actions.cyclePin(id);
    },
    toggleSidebar: () => {
      if (sidebarEnabled) grid.actions.toggleSidebar();
    },
    undo: () => grid.history.undo(),
    redo: () => grid.history.redo(),
    export: () => (exportMenuOpen = true),
    help: () => (shortcutsOpen = true),
    toggleExpand: () => {
      const f = table.getFocusedCell();
      if (!f) return;
      if (grid.isGroupRow(f.row)) toggleGroupRow(f.row);
      else if (props.treeData && f.row.getCanExpand()) f.row.toggleExpanded();
      else if (props.renderDetail) setDetail(table, f.row, !f.row.getIsExpanded(), detailModeOf(props), detailToggleOf(props));
    },
  };
  const hotkeys = useGridHotkeys(
    () => props.hotkeys,
    () => ({
      navigate,
      editable,
      actions: editable ? (fillOn ? actions : { ...actions, fillDown: undefined }) : { ...actions, clearCells: undefined, fillDown: undefined },
    }),
    () => scrollEl,
  );

  /* -------------------------------- export ------------------------------- */

  let exportProgress = $state.raw<{ loaded: number; total?: number } | null>(null);
  let exportMenuOpen = $state(false);
  let exportAbort: AbortController | null = null;

  // React's `exportData`: reads the columns, rows, selection and config as they are when it is called (untracked).
  const runExport = async (given: ExportOptions): Promise<void> => {
    const options = untrack(() => mergeExportOptions(given, props.exportDefaults));
    const snap = untrack(() => {
      const isServer = data.isServer;
      const scope = options.scope ?? (isServer ? 'loaded' : 'all');
      const cols = pickExportColumns(navColumns, grid.table.getAllLeafColumns().filter((c) => !isSystemColumn(c.id)), options.columns);
      const leaves = cols.map((c) => {
        const path: { id: string; label: string }[] = [];
        let cur = grid.columnIndex.get(c.id);
        while (cur) {
          path.unshift({ id: cur.id, label: grid.getLabel(cur.id) });
          cur = cur.parentId ? grid.columnIndex.get(cur.parentId) : undefined;
        }
        return { id: c.id, path };
      });
      // "Select all" across pages: the selected rows include ones that are not loaded. A group's or a tree's are not fetched:
      // the selection can't tell which of them were unticked with their group or parent.
      const allSelected = scope === 'selected' && grid.selection.state.mode === 'all';
      const fetchSelected = allSelected && !grid.serverGroups && !grid.tree;
      const fetchAll = (scope === 'all' || fetchSelected) && isServer ? props.fetchAllForExport : undefined;
      // With fetchAllForExport the rows arrive below; otherwise they are the rows shown now.
      let originals: TData[] | null = null;
      if (fetchAll) originals = null;
      // Server grouping: loaded rows, whether their group is open or not.
      else if (grid.serverGroups) originals = scope === 'selected' ? grid.selection.selectedRows() : grid.serverGroups.loadedRows();
      else if (scope === 'selected') originals = dataRowsInOrder().filter((r) => grid.selection.isSelected(r.id)).map((r) => r.original);
      else originals = dataRowsInOrder().map((r) => r.original);
      const config = grid.config;
      return {
        scope,
        cols,
        leaves,
        labels: cols.map((c) => grid.getLabel(c.id)),
        allSelected,
        fetchAll,
        originals,
        query: { sorting: config.sorting, columnFilters: config.columnFilters, globalFilter: config.globalFilter ?? '' },
        selection: grid.selection.state,
        getRowId: props.getRowId,
        isRowSelectable: props.isRowSelectable,
      };
    });
    const { scope, cols, leaves } = snap;
    const valueOf = (original: TData, index: number, col: GridColumn<TData>) =>
      getExportValue(col.accessorFn ? col.accessorFn(original, index) : undefined, original, col.columnDef.meta);

    let originals: TData[];
    if (snap.fetchAll) {
      const controller = new AbortController();
      exportAbort = controller;
      exportProgress = { loaded: 0 };
      try {
        originals = await snap.fetchAll({
          ...snap.query,
          signal: controller.signal,
          onProgress: (loaded, total) => (exportProgress = total === undefined ? { loaded } : { loaded, total }),
        });
      } finally {
        exportProgress = null;
        exportAbort = null;
      }
      if (controller.signal.aborted) return;
      if (snap.allSelected) originals = filterSelected(originals, snap.selection, snap.getRowId);
    } else {
      originals = snap.originals as TData[];
    }
    const selectable = snap.isRowSelectable;
    if (snap.allSelected && selectable) originals = originals.filter((o) => untrack(() => selectable(o)));

    // Untracked too: the values, formatters and sizes read here must not subscribe an app effect that called this.
    const rowsIn = originals;
    const exportTable: ExportTable = untrack(() => ({
      headerRows: buildExportHeaderRows(leaves),
      columns: cols.map((c, i) => ({ id: c.id, label: snap.labels[i] as string, width: c.getSize() })),
      rows: rowsIn.map((o, i) => cols.map((c) => valueOf(o, i, c))),
    }));
    const fileName = options.fileName ?? 'export';
    const includeHeaders = options.includeHeaders ?? true;
    if (options.format === 'xlsx') {
      const { exportExcel } = await import('@gridwise/core/export-excel');
      await exportExcel(exportTable, fileName, includeHeaders, options.sheetName);
    } else {
      exportCsv(exportTable, fileName, includeHeaders, { delimiter: options.csvDelimiter, decimal: options.csvDecimal });
    }
    untrack(() => props.onExport)?.({ ...options, scope });
  };

  /* ------------------------------ cell menu ------------------------------ */

  let cellMenu = $state.raw<CellMenuTarget | null>(null);
  // The ContextMenu key and Shift+F10 open the cell menu on the focused cell, as a right-click would.
  $effect(() => {
    const el = scrollEl;
    if (!el || !props.cellContextMenu) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey))) return;
      if (!isGridTarget(e.target, el) || grid.editing.active) return;
      const f = table.getFocusedCell();
      const anchor = f
        ? ownElement(el, `[data-row-id="${CSS.escape(f.row.id)}"] [role="gridcell"][data-col-id="${CSS.escape(f.column.id)}"]`)
        : null;
      if (!f || !anchor) return;
      e.preventDefault();
      cellMenu = { rowId: f.row.id, columnId: f.column.id, anchor };
    };
    el.addEventListener('keydown', onKeyDown);
    return () => el.removeEventListener('keydown', onKeyDown);
  });

  /* -------------------------------- render ------------------------------- */

  const ctx: GridUiContextValue<TData> = {
    grid,
    get props() {
      return props;
    },
    rootRef,
    scrollRef,
    searchRef,
    get portal() {
      return portalEl;
    },
    get layout() {
      return layout;
    },
    get rowVirtualizer() {
      return virtual.rowVirtualizer;
    },
    get columnVirtualizer() {
      return virtual.columnVirtualizer;
    },
    get dynamicRowHeight() {
      return dynamicRowHeight;
    },
    get headerRowCount() {
      return headerRowCount;
    },
    get classNames() {
      return classNames;
    },
    get rowHeight() {
      return rowHeight;
    },
    get headerHeight() {
      return headerHeight;
    },
    get isRtl() {
      return isRtl;
    },
    get floatingFilters() {
      return floatingFilters;
    },
    get filterOpenFor() {
      return filterOpenFor;
    },
    setFilterOpenFor: (id) => {
      filterOpenFor = id;
    },
    autosize,
    sizeColumnsToFit: () => fitToWidth(true),
    focusCell,
    moveRowEditor,
    fill,
    get rowDrag() {
      return rowDrag as never;
    },
    get onRenderError() {
      return props.onRenderError;
    },
    get getFilterOptions() {
      return props.getFilterOptions;
    },
    formatHotkey,
    copyRange: (withHeaders) => copyRange(withHeaders),
    exportData: (options) => runExport(options),
    get exportProgress() {
      return exportProgress;
    },
    cancelExport: () => exportAbort?.abort(),
    get exportMenuOpen() {
      return exportMenuOpen;
    },
    setExportMenuOpen: (open) => {
      exportMenuOpen = open;
    },
    openCellMenu: (target) => {
      cellMenu = target;
    },
    openShortcuts: () => {
      shortcutsOpen = true;
    },
    get getContextMenuItems() {
      return props.getContextMenuItems;
    },
  };
  setGridUi(ctx);

  const isInitialLoading = $derived(data.status === 'loading' && rows.length === 0);
  // Client rows are all here, so count the ones left by search and filters: there `totalCount` is every row.
  const dataRowCount = $derived(grid.pagination?.rowCount ?? (grid.tree || grid.serverGroups || !data.isServer ? rows.length : (data.totalCount ?? rows.length)));
  // React's banners: offer every row once all loaded rows are ticked and more exist; then say all are selected.
  const selectionBanner = $derived.by((): 'offer' | 'all' | null => {
    const sel = grid.selection.state;
    if (sel.mode === 'all') return 'all';
    if (!checkboxSelection || selectionMode !== 'multiple') return null;
    const moreThanLoaded = data.hasNextPage || (data.totalCount !== undefined && data.totalCount > rows.length);
    if (!moreThanLoaded) return null;
    return rows.length > 0 && rows.every((r) => grid.selection.isSelected(r.id)) ? 'offer' : null;
  });
  const showSidebar = $derived(sidebarEnabled && !!grid.config.sidebarOpen);
  const sidebarLeft = $derived(props.sidebar?.position === 'left');
  const isEmpty = $derived(!isInitialLoading && rows.length === 0 && data.status !== 'error');
  const showAnnouncer = $derived(editing.hasEditableColumns || !!props.rowDrag);

  const onfocusin = (e: FocusEvent) => {
    if (e.target === e.currentTarget && !table.getFocusedCell()) {
      const r = grid.rows[0];
      const c = navColumns[0];
      if (r && c) {
        keyboardNav = true;
        table.setFocusedCell(r.id, c.id);
      }
    }
  };
</script>

<div
  bind:this={rootEl}
  {@attach hotkeys.root}
  {...dirAttribute}
  data-dg-mode={colorMode}
  data-dg-theme={theme.name}
  data-dg-density={density}
  class="dg-root relative flex flex-col overflow-hidden border border-dg-border {classNames.root ?? ''}"
  style={rootStyle}
>
  {#snippet sidebarPanel()}
    <ColumnsSidebar
      options={props.sidebar ?? {}}
      tabs={sidebarTabs}
      open={showSidebar}
      tab={sidebarTab}
      onTabChange={(t) => (chosenTab = t)}
      returnFocus={() => (sidebarOpener?.isConnected ? sidebarOpener : scrollEl)}
    />
  {/snippet}
  <!-- React passes `null` as the default toolbar when `showToolbar` is false; a snippet that renders nothing is ours. -->
  {#snippet defaultToolbar()}{#if showToolbar}<Toolbar controls={props.toolbarControls} viewsEnabled={!!props.storage || !!props.views?.length || sidebarTabs.includes('views')} />{/if}{/snippet}
  {#if props.toolbar}{@render props.toolbar(defaultToolbar)}{:else}{@render defaultToolbar()}{/if}
  <HeaderDndContext axis={groupPanelOn ? 'free' : 'horizontal'} onMove={onHeaderDrop} getLabel={grid.getLabel}>
    {#if groupPanelOn}<GroupPanel />{/if}
    <FilterChips />
    {#if selectionBanner === 'offer'}
      <div role="status" class="flex items-center justify-center gap-2 border-b border-dg-border bg-dg-selected px-2 py-1 text-xs">
        <span>{grid.locale.rowsSelected(grid.selection.state.mode === 'some' ? grid.selection.state.selectedIds.length : 0)}</span>
        <button type="button" class="font-semibold text-dg-accent underline" onclick={() => grid.selection.selectAllAcrossPages()}>
          {grid.locale.selectAllAcrossPages(data.totalCount)}
        </button>
      </div>
    {/if}
    {#if selectionBanner === 'all'}
      <div role="status" class="flex items-center justify-center gap-2 border-b border-dg-border bg-dg-selected px-2 py-1 text-xs">
        <span>{grid.locale.allRowsSelected(grid.selection.count)}</span>
        <button type="button" class="font-semibold text-dg-accent underline" onclick={() => grid.selection.clear()}>
          {grid.locale.clearSelection}
        </button>
      </div>
    {/if}
    <div class="flex min-h-0 flex-1">
      {#if sidebarEnabled && sidebarLeft}{@render sidebarPanel()}{/if}
      <!-- The role is a grid or treegrid, both interactive; the checker can't see through the expression. -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <div
        bind:this={scrollEl}
        {@attach hotkeys.body}
        role={grid.tree || grid.grouped ? 'treegrid' : 'grid'}
        tabindex={focusedKey ? -1 : 0}
        aria-label={props['aria-label'] ?? grid.locale.grid}
        aria-rowcount={headerRowCount + pinnedTopCount + dataRowCount + pinnedBottomCount}
        aria-colcount={layout.displayColumns.length}
        aria-multiselectable={selectionMode === 'multiple' || undefined}
        aria-busy={data.isFetching || undefined}
        {onfocusin}
        class="relative min-w-0 flex-1 overflow-auto outline-none"
        style:overflow-anchor="none"
        style:scrollbar-gutter={props.fitColumns ? 'stable' : undefined}
      >
        {#if pinnedTopCount}
          <!-- One sticky block, so the pinned rows sit right under the header whatever its height. -->
          <div data-dg-sticky="top" class="sticky top-0 z-30">
            <Header />
            <PinnedRows side="top" rowIndexStart={headerRowCount + 1} />
          </div>
        {:else}
          <Header />
        {/if}
        {#if isInitialLoading}
          {#if props.loadingState}
            <Loading content={props.loadingState} />
          {:else}
            <!-- Decorative: the grid element is aria-busy while it fetches. React marks this block aria-busy, which
                 makes it an element the grid may not contain (axe aria-required-children, DECISIONS D45). -->
            <div aria-hidden="true" class="relative" style:height="{rowHeight * 8}px">
              {#each { length: 8 }, i (i)}
                <div
                  class="absolute start-0 flex items-center border-b border-dg-border"
                  style:top="{i * rowHeight}px"
                  style:height="{rowHeight}px"
                  style:width="{layout.totalWidth}px"
                >
                  {#each layout.displayColumns.slice(0, 12) as c (c.id)}
                    <div class="dg-cell shrink-0" style:width="{c.getSize()}px"><div class="dg-skeleton h-3 w-3/4 rounded"></div></div>
                  {/each}
                </div>
              {/each}
            </div>
          {/if}
        {:else if data.status === 'error' && rows.length === 0}
          <ErrorState error={data.error} retry={data.retry} render={props.errorState} />
        {:else if isEmpty}
          <Empty content={props.emptyState} />
        {:else}
          <VirtualBody threshold={loadMoreThreshold} />
        {/if}
        {#if data.status === 'error' && rows.length > 0}
          <ErrorState error={data.error} retry={data.retry} render={props.errorState} />
        {/if}
        {#if pinnedBottomCount}
          <div data-dg-sticky="bottom" class="sticky bottom-0 z-20">
            <PinnedRows side="bottom" rowIndexStart={headerRowCount + pinnedTopCount + dataRowCount + 1} />
            {#if props.showFooterTotals}<FooterTotals />{/if}
          </div>
        {:else if props.showFooterTotals}
          <FooterTotals />
        {/if}
      </div>
      {#if sidebarEnabled && !sidebarLeft}{@render sidebarPanel()}{/if}
    </div>
  </HeaderDndContext>
  <Pager />
  <div class="flex items-center justify-between border-t border-dg-border px-2 py-1 text-xs text-dg-muted" aria-live="polite">
    <span>
      {grid.pagination ? grid.locale.rowsCount(grid.pagination.rowCount ?? rows.length, undefined) : footerCount(grid.tree, rows.length, data.totalCount, grid.locale)}
    </span>
    {#if props.showSelectionSummary}<SelectionSummary />{/if}
    <span>
      {data.status === 'loadingMore' ? grid.locale.loadingMore : ''}{grid.selection.count ? ` ${grid.locale.rowsSelected(grid.selection.count)}` : ''}
    </span>
  </div>
  <!-- React's order (`DataGrid.tsx`). The dialog, the menu and the preview render into the portal element. -->
  {#if showAnnouncer}<Announcer bind:this={announcer} />{/if}
  <div bind:this={portalEl}></div>
  <ShortcutsDialog open={shortcutsOpen} onClose={() => (shortcutsOpen = false)} />
  <CellMenu target={cellMenu} onClose={() => (cellMenu = null)} />
  {#if props.rowDrag}<RowDragPreview />{/if}
</div>
