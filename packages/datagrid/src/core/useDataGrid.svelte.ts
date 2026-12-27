/**
 * The grid's logic without any markup (React's `useDataGrid`, renamed `createDataGrid` by D1).
 *
 * How React's hook maps here:
 * - `useMemo` → `$derived`, one per input, so each value recomputes only for React's deps.
 * - `useRef` holding the latest value → a live read (Svelte reads are never stale); a ref React keeps out of its deps
 *   is read with `untrack`.
 * - `useState` → `$state.raw` (never proxied: rows and configs stay the app's own objects, D15).
 * - `useEffect` / `useLayoutEffect` → `$effect` / `$effect.pre`, tracking only React's deps; neither runs on the server.
 * - The returned object is stable: value members are getters, methods never change.
 */
import { untrack } from 'svelte';
import { createDebouncer, createThrottler } from '@tanstack/svelte-pacer';
import {
  createTable,
  functionalUpdate,
  type CellSelectionState,
  type ColumnFiltersState,
  type ColumnPinningState,
  type ColumnSizingState,
  type ColumnVisibilityState,
  type ExpandedState,
  type GroupingState,
  type RowData,
  type SortingState,
  type SvelteTable,
  type Updater,
  type columnResizingState,
} from '@tanstack/svelte-table';
import type {
  Align,
  AlignmentConfig,
  DataGridProps,
  Density,
  FilterItem,
  GridColumnDef,
  GridConfig,
  GridRow,
  PinSide,
} from '../types';
import { gridFeatures, type GridFeatures } from './features';
import {
  buildTreeFromDefs,
  getDefaultAlignment,
  indexColumnDefs,
  isRenamable,
  isSystemColumn,
  asShape,
  prepareColumnDefs,
  type ColumnInfo,
} from './columns';
import {
  countSelected,
  createOverlayStore,
  getLeafIds,
  getPinSide,
  getRootId,
  indexTree,
  normalizeFilter,
  isServerGroupOpen,
  isServerNode,
  mergeBounds,
  mergeLocale,
  moveColumn as moveColumnInTree,
  orderTree,
  pinColumn as pinColumnInTree,
  setColumnLabel,
  setRowsSelected,
  setTreeRowSelected,
  treeCheckState,
  valuesEqual,
  type ColumnFilterValue,
  type ColumnNode,
  type GridLocale,
  type OverlayEntry,
  CONFIG_VERSION,
  sanitizeConfig,
  stableStringify,
  type ConfigDefaults,
} from '@gridwise/core';
import { handler, read, type MaybeGetter } from './getter';
import { rawArray, rawRecord } from './raw';
import { useGridConfig, type GridConfigApi } from '../features/persistence/useGridConfig.svelte';
import { useViews, type ViewsApi } from '../features/persistence/views.svelte';
import { useInfiniteRows, type DataQuery, type InfiniteStatus } from '../features/infinite/useInfiniteRows.svelte';
import { useRowSelection, type RowSelectionApi } from '../features/selection/useRowSelection.svelte';
import { groupCheckState, groupLeafIds } from '../features/grouping/groupSelection';
import { useServerGroups, type ServerGroupsApi } from '../features/grouping/useServerGroups.svelte';
import { useWarnOnce } from './warnOnce.svelte';
import { useTreeColumns, useTreeModel, type TreeState } from '../features/tree/useTreeData.svelte';
import type { GridEditingApi, GridHistory, GridPaginationApi, PaginationState, SelectionState } from '../types';
import { useCellEditing, type EditingInternal, type RangeContext } from '../features/editing/useCellEditing.svelte';

/** Props only the styled `<DataGrid>` reads: with `createDataGrid` you render (and size, and wire up) your own markup. */
export type DataGridUiProps =
  | 'theme'
  | 'colorMode'
  | 'classNames'
  | 'height'
  | 'showToolbar'
  | 'toolbar'
  | 'sidebar'
  | 'showGroupPanel'
  | 'groupPanelSize'
  | 'groupPanelHeight'
  | 'showFooterTotals'
  | 'showSelectionSummary'
  | 'floatingFilters'
  | 'filterConditions'
  | 'dateFilterPresets'
  | 'exportDefaults'
  | 'checkboxSelection'
  | 'copyHeaders'
  | 'hotkeys'
  | 'loadingState'
  | 'emptyState'
  | 'errorState'
  | 'getContextMenuItems'
  | 'getFilterOptions'
  | 'onExport'
  | 'onRenderError'
  | 'onRowClick'
  | 'onRowDoubleClick'
  | 'onCellClick'
  | 'onCellContextMenu'
  | 'onScrollEnd'
  | 'loadMoreThreshold'
  | 'detailHeight'
  | 'detailExpandMode'
  | 'onDetailExpandedChange';

export type UseDataGridOptions<TData extends RowData> = Omit<DataGridProps<TData>, DataGridUiProps> & {
  /** Display-only columns prepended and pinned to the start (e.g. the checkbox column). */
  systemColumns?: GridColumnDef<TData>[];
};

/** Loading state of the grid's rows, the same shape for client, server and external data (`grid.data`). */
export interface DataState {
  /** `'loading'` for the first page, `'loadingMore'` for later ones, `'error'` after a failure. Client data is always `'success'`. */
  status: InfiniteStatus;
  /** The last loading error, or a falsy value. */
  error: unknown;
  /** Whether more rows can be loaded. Always `false` for client data. */
  hasNextPage: boolean;
  /** A request is in flight. */
  isFetching: boolean;
  /** Total rows if known: the data length on the client, the server's `totalCount` otherwise. */
  totalCount: number | undefined;
  /** The rows come from `fetchPage` or `dataSource`. */
  isServer: boolean;
  /** Loads the next page. Does nothing for client data. */
  fetchNextPage: () => void;
  /** Loads again after an error. */
  retry: () => void;
  /** Reloads the server rows from the first page. Does nothing for client data. */
  refresh: () => void;
}

/** Layout actions for headless UIs (`grid.actions`). Each change goes through the config, so it can be undone. */
export interface GridActions {
  /**
   * Moves a column (or column group) to where `overId` is. Returns `false` when the move isn't allowed (a locked or
   * unmovable column, or a different parent group).
   */
  moveColumn: (activeId: string, overId: string) => boolean;
  /** Whether the user may drag this column (`movable` isn't `false` and it isn't `lockPosition`). */
  canMoveColumn: (id: string) => boolean;
  /** Pins a column (or group) to a side, or unpins it with `false`. */
  pinColumn: (id: string, side: PinSide | false) => void;
  /** Steps a column's pinning: unpinned → left → right → unpinned. */
  cyclePin: (id: string) => void;
  /** The side a column is pinned to, or `false`. */
  getPinSide: (id: string) => PinSide | false;
  /** Sets a column's cell or header alignment. */
  setAlign: (id: string, target: 'cell' | 'header', align: Align) => void;
  /** A column's current cell and header alignment, including defaults. */
  getAlign: (id: string) => Required<AlignmentConfig>;
  /** Shows or hides columns. Groups apply to their leaf columns; columns with `hideable: false` aren't hidden. */
  setVisibility: (ids: string[], visible: boolean) => void;
  /** Sets a column's filter; `undefined` clears it. */
  setColumnFilter: (id: string, value: ColumnFilterValue | undefined) => void;
  /** Clears every column filter and the quick search. */
  clearFilters: () => void;
  /** Sets the quick search text. */
  setGlobalFilter: (value: string) => void;
  /** Replaces the sorting. */
  setSorting: (sorting: SortingState) => void;
  /** Opens or closes the sidebar; toggles it when `open` is omitted. Not recorded for undo. */
  toggleSidebar: (open?: boolean) => void;
  /** Sets the row density. */
  setDensity: (density: Density) => void;
  /** Sets the grouped column ids, outermost first; `[]` ungroups. */
  setGrouping: (grouping: string[]) => void;
  /** Sets the width of the given columns, in pixels. Other columns keep theirs. */
  setColumnSizes: (sizes: Record<string, number>) => void;
  /**
   * Gives a column (or column group) another title; `undefined` or an empty one restores the original. Works without
   * `columnRenaming`, which is about the grid's own UI. Does nothing for a column that isn't renamable (`meta.renamable`).
   */
  renameColumn: (id: string, label: string | undefined) => void;
  /** Resets a column's (or group's) title, width, visibility, alignment and pinning to the defaults. */
  resetColumn: (id: string) => void;
  /** Resets the whole layout, like `ref.resetConfig()`. */
  resetColumns: () => void;
}

/**
 * What `createDataGrid` returns: the grid's state and actions, for rendering your own markup. Value members are
 * getters, so reading them in a template, `$derived` or `$effect` stays current; methods never change.
 */
export interface DataGridInstance<TData extends RowData> {
  /** The underlying TanStack Table instance. */
  readonly table: SvelteTable<GridFeatures, TData>;
  /**
   * The rows to render, in display order: data rows plus group rows when grouped. Collapsed rows are left out. With
   * `pagination`, only the current page's rows.
   */
  readonly rows: GridRow<TData>[];
  /** Pagination state and actions, or null without `pagination` (or with `fetchGroups` / `dataSource`). */
  readonly pagination: GridPaginationApi | null;
  /** The current layout. */
  readonly config: GridConfig;
  /** Layout state and actions. Undo and redo are in `history`. */
  readonly configApi: GridConfigApi;
  /** Undo and redo for edits and layout changes, on one timeline. */
  readonly history: GridHistory;
  /** Column hierarchy in the current display order. */
  readonly columnTree: ColumnNode[];
  /** Every column and column group by id, as nodes of `columnTree`. */
  readonly columnIndex: Map<string, ColumnNode>;
  /** A column's definition details (label, meta, parent group), or undefined for an unknown id. */
  getColumnInfo: (id: string) => ColumnInfo | undefined;
  /** A column's plain-text label: the title the user gave it, else `meta.label`, else a string `header`, else the id. */
  getLabel: (id: string) => string;
  /** Loading state and actions for the rows. */
  readonly data: DataState;
  /** Row selection state and actions. */
  readonly selection: RowSelectionApi & {
    /** How many rows are selected; undefined when every row is selected and the server total is unknown. */
    readonly count: number | undefined;
    /** The selected rows' data (on the server, only the loaded rows). */
    selectedRows: () => TData[];
    /** Checkbox state; with tree data a parent is `mixed` when some of its rows are selected. */
    checkState: (id: string) => 'checked' | 'mixed' | 'unchecked';
  };
  /** Tree data state, or null when `treeData` isn't set. */
  readonly tree: (TreeState<TData> & { expandAll: () => void; collapseAll: () => void }) | null;
  /** Every selectable data row id: all tree nodes, all filtered rows when grouped (collapsed ones too), else the rows. */
  readonly allRowIds: string[];
  /** True for a group header row. */
  isGroupRow: (row: GridRow<TData>) => boolean;
  /** Server grouping state (`fetchGroups` + `fetchPage` while grouped), else null. */
  readonly serverGroups: Omit<ServerGroupsApi<TData>, 'tree'> | null;
  /** Row grouping is available (off with `treeData` or `renderDetail`). */
  readonly groupingEnabled: boolean;
  /** Rows are currently grouped. */
  readonly grouped: boolean;
  /** Layout actions: move, pin, align, hide, filter, sort, group and reset columns. */
  readonly actions: GridActions;
  /** Saved views: the list, the active one, and actions to apply, save, rename or delete them. */
  readonly views: ViewsApi;
  /** The UI text in use: English merged with the `locale` option. */
  readonly locale: GridLocale;
  /** The options `createDataGrid` was called with (the getter's current result). */
  readonly options: UseDataGridOptions<TData>;
  /** Cell editing state and actions. */
  readonly editing: GridEditingApi<TData>;
}

const EMPTY: never[] = [];
const noop = () => undefined;

/**
 * The grid's logic without any markup: column model and rules, config with
 * undo/redo and persistence, data loading, sorting, filtering, selection and
 * saved views. `DataGrid` renders this; the headless entry exports it as is.
 *
 * Pass the options as a getter (`() => ({ columns, data })`) so changes reach the grid, or as a plain object for a
 * grid whose options never change. Call it while a component initialises (it uses effects and context).
 */
export function createDataGrid<TData extends RowData>(options: MaybeGetter<UseDataGridOptions<TData>>): DataGridInstance<TData> {
  const opts = () => read(options);
  // One derived per option, so a getter that builds a new options object each time doesn't recompute everything.
  const userColumns = $derived(opts().columns);
  const clientData = $derived(opts().data);
  const fetchPage = $derived(opts().fetchPage);
  const dataSource = $derived(opts().dataSource);
  const pageSize = $derived(opts().pageSize ?? 100);
  const getRowId = $derived(opts().getRowId);
  const selectionMode = $derived(opts().selectionMode ?? 'none');
  const isRowSelectable = $derived(opts().isRowSelectable);
  const systemColumns = $derived(opts().systemColumns);
  const storage = $derived(opts().storage);
  const storageKey = $derived(opts().storageKey ?? 'datagrid');
  const configVersion = $derived(opts().configVersion ?? CONFIG_VERSION);
  const treeDataOption = $derived(opts().treeData);
  const renderDetail = $derived(opts().renderDetail);
  // Cached: getRowCanExpand runs per row, and reading the options getter there rebuilds the options object each time.
  const hasDetailOption = $derived(opts().hasDetail);
  const fetchGroups = $derived(opts().fetchGroups);
  const initialDensity = $derived(opts().initialConfig?.density);
  const initialSidebarOpen = $derived(opts().initialConfig?.sidebarOpen);
  const groupDefaultExpanded = $derived(opts().groupDefaultExpanded ?? 0);
  const localeOption = $derived(opts().locale);

  const isServer = $derived(!!fetchPage || !!dataSource);
  const manualSorting = $derived(opts().manualSorting ?? isServer);
  const manualFiltering = $derived(opts().manualFiltering ?? isServer);
  const locale = $derived(mergeLocale(localeOption));
  // Edited values by row and column id; editable columns read through it.
  const overlay = createOverlayStore();
  // React re-renders on every overlay change (useSyncExternalStore); here a counter makes overlay reads reactive.
  let overlayTick = $state(0);
  $effect(() => overlay.subscribe(() => overlayTick++));
  // Tree data adds its own column and wraps the others' accessors.
  const treeColumns = useTreeColumns<TData>(() => ({ columns: userColumns, treeData: treeDataOption, locale }));
  const columns = $derived(treeColumns.columns);

  /* ----------------------------- column model ----------------------------- */

  const shapes = $derived(columns.map(asShape));
  const tree = $derived(buildTreeFromDefs(shapes));
  const columnInfo = $derived(indexColumnDefs(shapes));
  // Built-in columns (checkbox, expand) aren't in the user's tree but still carry meta (e.g. align).
  const systemInfo = $derived(indexColumnDefs((systemColumns ?? []).map(asShape)));
  const systemIds = $derived((systemColumns ?? []).map((c) => asShape(c).id ?? ''));

  const defaults: ConfigDefaults = $derived({
    tree,
    alignment: {},
    columnVisibility: {},
    density: initialDensity ?? 'standard',
    sidebarOpen: initialSidebarOpen ?? false,
    version: configVersion,
  });

  // One counter orders layout and edit undo steps on a single timeline.
  let seq = 0;
  const nextSeq = () => ++seq;
  let clearEditRedo: (() => void) | null = null;
  const configApi = useGridConfig(() => {
    const o = opts();
    return {
      defaults,
      ...(o.initialConfig ? { initialConfig: o.initialConfig } : {}),
      ...(o.config ? { config: o.config } : {}),
      ...(o.onConfigChange ? { onConfigChange: o.onConfigChange } : {}),
      ...(storage ? { storage } : {}),
      storageKey,
      ...(o.migrate ? { migrate: o.migrate } : {}),
      nextSeq,
      onPush: () => clearEditRedo?.(),
    };
  });
  const config = $derived(configApi.config);
  const update = configApi.update;
  // React's `configRef`: the config handlers build on, read without subscribing.
  const configNow = () => untrack(() => configApi.config);

  const columnOrder = $derived(config.columnOrder);
  const orderedTree = $derived(orderTree(tree, columnOrder));
  const columnIndex = $derived(indexTree(orderedTree));

  /* ------------------------------- data ---------------------------------- */

  const groupingEnabled = $derived(!treeDataOption && !renderDetail);
  const configGrouping = $derived(config.grouping);
  const activeGrouping = $derived((groupingEnabled ? (configGrouping ?? EMPTY) : EMPTY) as string[]);

  const sorting = $derived(config.sorting);
  const columnFilters = $derived(config.columnFilters);
  const globalFilter = $derived(config.globalFilter ?? '');
  const query: DataQuery = $derived({ sorting, columnFilters, globalFilter, grouping: activeGrouping });
  // Pagination: the page goes back to the first one whenever the query changes.
  const paginated = $derived(!!opts().pagination && !fetchGroups && !dataSource);
  useWarnOnce(
    () => !!opts().pagination && !paginated,
    '[svelte-gridwise] `pagination` is ignored with `fetchGroups` or `dataSource`, which keep infinite scroll.',
  );
  const pageQueryKey = $derived(stableStringify(query));
  // React's `useState({ pageIndex: 0, pageSize: options.pageSize ?? 25, key })`, taken when first needed.
  let pageState = $state.raw<{ pageIndex: number; pageSize: number; key: string } | undefined>(undefined);
  const pageBase = $derived(pageState ?? { pageIndex: 0, pageSize: opts().pageSize ?? 25, key: pageQueryKey });
  // React resets the page while rendering when the query changes; derive the same page here (and store it below).
  const page = $derived(paginated && pageBase.key !== pageQueryKey ? { ...pageBase, pageIndex: 0, key: pageQueryKey } : pageBase);
  let expanded = $state.raw<ExpandedState>({});
  const setExpanded = (updater: Updater<ExpandedState>) => {
    expanded = functionalUpdate(updater, untrack(() => expanded));
  };
  // Server grouping: lazy group levels from fetchGroups; without it, grouped server data groups the loaded rows.
  const serverGrouping = $derived(activeGrouping.length > 0 && !!fetchGroups && !!fetchPage);
  const serverGroupsBox = useServerGroups<TData>(() => ({
    enabled: serverGrouping,
    fetchGroups,
    fetchPage,
    grouping: activeGrouping,
    query,
    pageSize,
    defaultExpanded: groupDefaultExpanded,
    expanded,
    setExpanded,
    stuckCursorMessage: locale.serverCursorStuck,
  }));
  const serverGroups = $derived(serverGroupsBox.current);
  useWarnOnce(
    () => activeGrouping.length > 0 && !!fetchPage && !fetchGroups,
    '[svelte-gridwise] Grouping server data without `fetchGroups` groups only the loaded rows. Pass `fetchGroups` to group on the server.',
  );
  const infinite = useInfiniteRows<TData>(() => ({
    fetchPage,
    pageSize: paginated ? page.pageSize : pageSize,
    query,
    enabled: !serverGrouping,
    stuckCursorMessage: locale.serverCursorStuck,
    ...(paginated ? { paged: { pageIndex: page.pageIndex } } : {}),
  }));

  const rowsData: TData[] = $derived.by(() => {
    if (dataSource) return dataSource.rows as TData[];
    if (fetchPage) return infinite.rows;
    return (clientData ?? EMPTY) as TData[];
  });

  const data: DataState = $derived.by(() => {
    if (dataSource) {
      return {
        status: dataSource.error ? 'error' : dataSource.isLoading ? 'loading' : dataSource.isFetching ? 'loadingMore' : 'success',
        error: dataSource.error,
        hasNextPage: dataSource.hasNextPage,
        isFetching: dataSource.isFetching,
        totalCount: dataSource.totalCount,
        isServer: true,
        fetchNextPage: dataSource.fetchNextPage,
        retry: dataSource.retry,
        refresh: dataSource.retry,
      };
    }
    const server = serverGroups;
    if (server) {
      return {
        status: server.status,
        error: server.error,
        hasNextPage: false,
        isFetching: server.isFetching,
        totalCount: server.totalCount,
        isServer: true,
        fetchNextPage: noop,
        retry: () => server.retry(),
        refresh: () => server.retry(),
      };
    }
    if (fetchPage) {
      return {
        status: infinite.status,
        error: infinite.error,
        hasNextPage: infinite.hasNextPage,
        isFetching: infinite.isFetching,
        totalCount: infinite.totalCount,
        isServer: true,
        fetchNextPage: infinite.fetchNextPage,
        retry: infinite.retry,
        refresh: infinite.refresh,
      };
    }
    return {
      status: 'success',
      error: null,
      hasNextPage: false,
      isFetching: false,
      totalCount: clientData?.length,
      isServer: false,
      fetchNextPage: noop,
      retry: noop,
      refresh: noop,
    };
  });

  /* --------------------------- transient state --------------------------- */

  let columnResizing = $state.raw<columnResizingState>({
    columnSizingStart: [],
    deltaOffset: null,
    deltaPercentage: null,
    isResizingColumn: false,
    startOffset: null,
    startSize: null,
  });
  let cellSelection = $state.raw<CellSelectionState>([]);

  /* ------------------------------ tree data ------------------------------ */

  const treeModel = useTreeModel<TData>(() => ({
    kind: treeColumns.kind,
    data: rowsData,
    optionsRef: treeColumns.optionsRef,
    getRowId,
    columns,
    clientFiltering: !manualFiltering,
    columnFilters,
    globalFilter,
    setExpanded,
  }), treeColumns.treeRef);
  const treeState = $derived(treeModel.state);
  // React's refs over these: read where used, never a dependency.
  const treeNow = () => untrack(() => treeModel.state);
  const serverGroupsNow = () => untrack(() => serverGroupsBox.current);

  /* ------------------------------ handlers ------------------------------- */

  const stripSystem = (ids: string[]) => ids.filter((id) => !isSystemColumn(id));
  const callback = <K extends keyof UseDataGridOptions<TData>>(key: K) => untrack(() => opts()[key]);

  const setSortingConfig = (updater: Updater<SortingState>) => {
    const next = functionalUpdate(updater, configNow().sorting);
    update((c) => ({ ...c, sorting: next }), { type: 'sort', sorting: next });
    callback('onSortChange')?.(next);
  };

  const setFiltersConfig = (updater: Updater<ColumnFiltersState>) => {
    const prev = configNow().columnFilters;
    // normalizeFilter returns undefined for an unfinished filter and for anything that isn't a ColumnFilterValue.
    const next = functionalUpdate(updater, prev).flatMap((f): FilterItem[] => {
      const value = normalizeFilter(f.value as ColumnFilterValue);
      return value ? [value === f.value ? (f as FilterItem) : { ...f, value }] : [];
    });
    const changed =
      next.find((f) => prev.find((p) => p.id === f.id)?.value !== f.value) ?? prev.find((p) => !next.some((f) => f.id === p.id));
    update((c) => ({ ...c, columnFilters: next }), {
      type: 'filter',
      columnId: changed?.id ?? null,
      value: changed ? next.find((f) => f.id === changed.id)?.value : undefined,
    });
    callback('onFilterChange')?.(next, configNow().globalFilter ?? '');
  };

  const setGlobalFilterConfig = (updater: Updater<unknown>) => {
    const raw = functionalUpdate(updater, configNow().globalFilter ?? '');
    const next = typeof raw === 'string' ? raw : '';
    if (next === (configNow().globalFilter ?? '')) return;
    update((c) => ({ ...c, globalFilter: next }), { type: 'globalFilter', value: next }, { coalesceKey: 'search' });
    callback('onFilterChange')?.(configNow().columnFilters, next);
  };

  const emitResize = createDebouncer(
    (sizing: Record<string, number>) => {
      callback('onColumnSizingChange')?.(sizing);
    },
    { wait: 200 },
  );
  const commitSizing = (next: ColumnSizingState) => {
    const ids = Object.keys(next).filter((id) => next[id] !== configNow().columnSizing[id]);
    update((c) => ({ ...c, columnSizing: next }), { type: 'resize', columnIds: ids }, { coalesceKey: 'resize' });
    emitResize.maybeExecute(next);
  };
  // Resizing fires on every pointer move: throttle commits to one per frame.
  const throttledSizing = createThrottler(commitSizing, { wait: 16, leading: true, trailing: true });
  const setSizingConfig = (updater: Updater<ColumnSizingState>) =>
    throttledSizing.maybeExecute(functionalUpdate(updater, configNow().columnSizing));

  const setVisibilityConfig = (updater: Updater<ColumnVisibilityState>) => {
    const prev = configNow().columnVisibility;
    const next = functionalUpdate(updater, prev);
    const changed = Object.keys(next).filter((id) => (next[id] ?? true) !== (prev[id] ?? true));
    if (changed.length === 0) return;
    const visible = next[changed[0] as string] ?? true;
    update((c) => ({ ...c, columnVisibility: next }), { type: 'visibility', columnIds: changed, visible });
    callback('onColumnVisibilityChange')?.(next);
  };

  const setOrderConfig = (updater: Updater<string[]>) => {
    const next = stripSystem(functionalUpdate(updater, configNow().columnOrder));
    update((c) => ({ ...c, columnOrder: next }), { type: 'order', columnId: '', from: -1, to: -1 });
  };

  const setPinningConfig = (updater: Updater<ColumnPinningState>) => {
    const prev = configNow().columnPinning;
    const next = functionalUpdate(updater, { start: [...untrack(() => systemIds), ...prev.left], end: prev.right });
    const pinning = { left: stripSystem(next.start), right: stripSystem(next.end) };
    update((c) => ({ ...c, columnPinning: pinning }), { type: 'pin', columnIds: [], from: false, to: false });
  };

  const setGroupingConfig = (updater: Updater<GroupingState>) => {
    const next = functionalUpdate(updater, configNow().grouping ?? []);
    update((c) => ({ ...c, grouping: next }), { type: 'grouping', grouping: next });
  };

  /* ------------------------------- table --------------------------------- */

  const preparedColumns = $derived([...(systemColumns ?? []), ...prepareColumnDefs(columns, overlay)]);
  // Built once per change: svelte-table syncs options on every state change, and a new array there makes TanStack
  // rebuild every column.
  const tableColumns = $derived(rawArray(preparedColumns));
  const defaultColumn = $derived(rawRecord({ size: 150, minSize: 48, maxSize: 1000, ...opts().defaultColumn }));

  const tableColumnOrder = $derived([...systemIds, ...columnOrder]);
  const columnPinning = $derived(config.columnPinning);
  const tablePinning = $derived<ColumnPinningState>({ start: [...systemIds, ...columnPinning.left], end: columnPinning.right });

  const tableRowId = (row: TData, index: number) => {
    const id = untrack(() => getRowId);
    if (isServerNode(row)) return row.id;
    const t = treeNow();
    return t ? t.idOf(row) || id(row, index) : id(row, index);
  };
  overlay.idOf = tableRowId as (row: unknown, index: number) => string;
  const baseData = $derived(serverGroups ? (serverGroups.tree.roots as TData[]) : treeState ? treeState.visible.roots : rowsData);
  // A new array whenever the overlay's values change, so TanStack rebuilds the row model (and its cached values) once
  // per edit.
  // Always a raw array: svelte-table keeps its options in a deep `$state`, which would proxy the rows (D15).
  const overlayValues = $derived((void overlayTick, overlay.valueVersion));
  const tableData = $derived.by(() => {
    void overlayValues;
    return rawArray(baseData);
  });

  const tableState = {
    get columnOrder() {
      return tableColumnOrder;
    },
    get columnSizing() {
      return config.columnSizing;
    },
    get columnVisibility() {
      return config.columnVisibility;
    },
    get columnPinning() {
      return tablePinning;
    },
    get sorting() {
      return sorting;
    },
    get columnFilters() {
      return columnFilters;
    },
    get globalFilter() {
      return globalFilter;
    },
    get grouping() {
      return activeGrouping;
    },
    get columnResizing() {
      return columnResizing;
    },
    get cellSelection() {
      return cellSelection;
    },
    get expanded() {
      return expanded;
    },
  };

  // Options that React adds or leaves out are getters here that return undefined when React leaves them out:
  // createTable reads its option keys once, and (as React's `setOptions` merge) an undefined value keeps the previous one.
  const table = createTable<GridFeatures, TData>({
    features: gridFeatures,
    get columns() {
      return tableColumns;
    },
    get data() {
      return tableData;
    },
    getRowId: tableRowId,
    get getSubRows() {
      if (serverGroups) return (row: TData) => serverGroupsNow()?.tree.children.get(row) as TData[] | undefined;
      if (treeState) return (row: TData) => treeNow()?.visible.children.get(row);
      return undefined;
    },
    get getRowCanExpand() {
      if (serverGroups) return (row: GridRow<TData>) => isServerNode(row.original) && row.original.__dgServer === 'group';
      if (renderDetail && !treeState) {
        return (row: GridRow<TData>) => {
          const hasDetail = untrack(() => hasDetailOption);
          return !hasDetail || !!hasDetail(row.original);
        };
      }
      return undefined;
    },
    // A raw record each time (see `core/raw.ts`), so the config values TanStack reads stay the config's own.
    get state() {
      return rawRecord(tableState);
    },
    onSortingChange: setSortingConfig,
    onColumnFiltersChange: setFiltersConfig,
    onGlobalFilterChange: setGlobalFilterConfig,
    onColumnSizingChange: setSizingConfig,
    onColumnVisibilityChange: setVisibilityConfig,
    onColumnOrderChange: setOrderConfig,
    onColumnPinningChange: setPinningConfig,
    onGroupingChange: setGroupingConfig,
    onColumnResizingChange: (updater: Updater<columnResizingState>) => {
      columnResizing = functionalUpdate(updater, untrack(() => columnResizing));
    },
    onCellSelectionChange: (updater: Updater<CellSelectionState>) => {
      cellSelection = functionalUpdate(updater, untrack(() => cellSelection));
    },
    onExpandedChange: setExpanded,
    get manualSorting() {
      return manualSorting;
    },
    // With tree data the grid filters the tree itself (keeping ancestors of matches).
    get manualFiltering() {
      return manualFiltering || !!treeState;
    },
    get manualGrouping() {
      return serverGrouping;
    },
    // "Expand all" never opens a last-level server group (that would load its rows), so it mustn't report itself open.
    get getIsRowExpanded() {
      if (!serverGrouping) return undefined;
      return (row: GridRow<TData>) => {
        const e = untrack(() => expanded);
        const n = row.original;
        if (isServerNode(n) && n.__dgServer === 'group') return isServerGroupOpen(e, row.id, n.path, untrack(() => activeGrouping).length);
        return e === true || !!e[row.id];
      };
    },
    globalFilterFn: 'gridGlobal',
    columnResizeMode: 'onChange',
    get columnResizeDirection() {
      return opts().dir === 'rtl' ? 'rtl' : 'ltr';
    },
    get enableCellSelection() {
      return opts().cellSelection ?? true;
    },
    enableCellRangeSelection: true,
    enableCellSelectionDrag: true,
    enableMultiSort: true,
    sortDescFirst: false,
    isMultiSortEvent: (e: unknown) => typeof e === 'object' && e !== null && 'shiftKey' in e && e.shiftKey === true,
    autoResetCellSelection: false,
    // New data (live updates, a loaded server group) must not collapse what the user opened.
    autoResetExpanded: false,
    get defaultColumn() {
      return defaultColumn;
    },
  } as Parameters<typeof createTable<GridFeatures, TData>>[0]);

  const rows = $derived(table.getRowModel().rows as GridRow<TData>[]);
  const pageRowCount = $derived(isServer ? data.totalCount : rows.length);
  const pageCount = $derived(pageRowCount === undefined ? undefined : Math.max(1, Math.ceil(pageRowCount / page.pageSize)));
  const pageIndex = $derived(paginated && pageCount !== undefined ? Math.min(page.pageIndex, pageCount - 1) : page.pageIndex);
  // React stores the reset (new query) and the clamp (data shrank below the page) while rendering; here a pre-effect
  // stores what `page` and `pageIndex` already derive, so the page stays where it landed when the data grows back.
  $effect.pre(() => {
    if (!paginated) return;
    const next = page.pageIndex === pageIndex ? page : { ...page, pageIndex };
    untrack(() => {
      if (pageState !== next && (pageState === undefined || pageState.pageIndex !== next.pageIndex || pageState.key !== next.key || pageState.pageSize !== next.pageSize)) {
        pageState = next;
      }
    });
  });
  const pageRows = $derived(paginated && !isServer ? rows.slice(pageIndex * page.pageSize, (pageIndex + 1) * page.pageSize) : rows);
  // Selection ranges index into the rendered rows, so on a page they must index into that page.
  const rowsNow = () => untrack(() => pageRows);

  // Data rows, without group rows. When grouped on the client, rows inside collapsed groups count too.
  const grouped = $derived(activeGrouping.length > 0);
  const clientGrouped = $derived(grouped && !serverGrouping);

  // groupDefaultExpanded: open groups above that depth (-1 = all) the first time they appear,
  // so a group the user collapsed stays collapsed when the data changes.
  const seenGroups = new Set<string>();
  const groupedFlatRows = $derived(clientGrouped ? (table.getGroupedRowModel().flatRows as GridRow<TData>[]) : (EMPTY as GridRow<TData>[]));
  $effect.pre(() => {
    const flat = groupedFlatRows;
    const depth = groupDefaultExpanded;
    if (!depth) return;
    untrack(() => {
      const open: Record<string, boolean> = {};
      let any = false;
      for (const r of flat) {
        if (!r.getIsGrouped() || seenGroups.has(r.id)) continue;
        seenGroups.add(r.id);
        if (depth < 0 || r.depth < depth) {
          open[r.id] = true;
          any = true;
        }
      }
      if (any) setExpanded((prev) => (prev === true ? prev : { ...prev, ...open }));
    });
  });
  const filteredRows = $derived(table.getFilteredRowModel().rows as GridRow<TData>[]);
  const leafRows = $derived(clientGrouped ? filteredRows : serverGroups ? rows.filter((r) => !isServerNode(r.original)) : rows);
  const leafById = $derived(new Map(leafRows.map((r) => [r.id, r])));
  const leafByIdNow = () => untrack(() => leafById);
  const allRowIds = $derived(treeState ? treeState.allIds : leafRows.map((r) => r.id));
  const isGroupRow = (row: GridRow<TData>) => row.getIsGrouped() || (isServerNode(row.original) && row.original.__dgServer === 'group');
  // Every checkbox asks on each render whether its row is a group, so look group rows up by id
  // (an empty map when the grid isn't grouped) instead of scanning the rows.
  const groupRows = $derived(grouped ? new Map(rows.filter(isGroupRow).map((r) => [r.id, r])) : new Map<string, GridRow<TData>>());
  const groupRowById = (id: string) => untrack(() => groupRows).get(id);
  /** Ids of a group's data rows: all of them on the client, the loaded ones on the server. */
  const groupRowLeafIds = (row: GridRow<TData>): string[] => {
    const node = row.original;
    if (isServerNode(node)) {
      if (node.__dgServer !== 'group') return [];
      const id = untrack(() => getRowId);
      return (serverGroupsNow()?.loadedRows(node.path) ?? []).map((r, i) => id(r, i));
    }
    return groupLeafIds(row);
  };

  /* ------------------------------ selection ------------------------------ */

  // Server groups: loaded rows of a collapsed group aren't in the row model, but selecting the group still selects them.
  const serverRowById = $derived.by(() => {
    const loaded = serverGroups?.loadedRows;
    const selectable = isRowSelectable;
    return loaded && selectable ? new Map(loaded().map((r, i) => [getRowId(r, i), r])) : null;
  });
  const selectableFn = (id: string) => {
    const selectable = untrack(() => isRowSelectable);
    if (!selectable) return true;
    const loaded = untrack(() => serverRowById)?.get(id);
    if (loaded !== undefined) return selectable(loaded);
    const t = treeNow();
    if (t) {
      // Tree rows may be collapsed (not in `rows`); filler rows have no data to check.
      const node = t.nodeById.get(id);
      return node === undefined || t.model.fillers.has(node) ? true : selectable(node);
    }
    const row = leafByIdNow().get(id);
    return row ? selectable(row.original) : true;
  };
  /** Selected data rows: with tree data, every node (expanded or not), fillers excluded. */
  // Reads tracked, so `selection.selectedRows()` in a template stays current; inside a handler nothing subscribes.
  const selectedData = (state: SelectionState): TData[] => {
    const set = new Set(state.mode === 'all' ? state.excludedIds : state.selectedIds);
    const has = (id: string) => (state.mode === 'all' ? !set.has(id) : set.has(id));
    const t = treeModel.state;
    if (t) return t.model.all.filter((n) => !t.model.fillers.has(n) && has(t.idOf(n)));
    const server = serverGroupsBox.current;
    const id = getRowId;
    if (server) return server.loadedRows().filter((r, i) => has(id(r, i)));
    const out: TData[] = [];
    for (const r of leafById.values()) if (has(r.id)) out.push(r.original);
    return out;
  };
  const selectionBase = useRowSelection(() => ({
    mode: selectionMode,
    getRowIdsAt: (i) => {
      const row = rowsNow()[i];
      if (!row) return [];
      // A collapsed group stands for its rows; an open group's rows are in the range themselves.
      if (isGroupRow(row)) return row.getIsExpanded() ? [] : groupRowLeafIds(row);
      if (isServerNode(row.original)) return [];
      return [row.id];
    },
    isSelectable: selectableFn,
    onChange: (state) => callback('onSelectionChange')?.(state, selectedData(state)),
  }));

  // Tree data: selecting a parent selects its descendants, and parents follow their children.
  const selectDescendants = $derived(!!treeState && selectionMode === 'multiple' && treeDataOption?.selectDescendants !== false);
  const nodeSelectable = (n: TData) => {
    const t = treeNow();
    return t ? selectableFn(t.idOf(n)) : true;
  };
  const setTree = (base: SelectionState, id: string, value: boolean): boolean => {
    const t = treeNow();
    const node = t?.nodeById.get(id);
    if (!t || node === undefined || !selectableFn(id)) return false;
    selectionBase.setState(setTreeRowSelected(base, t.model, node, value, t.idOf, nodeSelectable));
    return true;
  };
  const groupLeaves = (id: string) => {
    const group = groupRowById(id);
    return group ? groupRowLeafIds(group).filter(selectableFn) : undefined;
  };
  // Reactive where it's read (a checkbox's `checked`): the selection state, the tree and the group rows.
  const checkState = (id: string): 'checked' | 'mixed' | 'unchecked' => {
    void groupRows;
    const leaves = groupLeaves(id);
    if (leaves) return groupCheckState(leaves, selectionBase.isSelected);
    const t = treeState;
    const node = t?.nodeById.get(id);
    if (selectDescendants && t && node !== undefined) {
      return treeCheckState(selectionBase.state, t.model, node, t.idOf, nodeSelectable);
    }
    return selectionBase.isSelected(id) ? 'checked' : 'unchecked';
  };
  const toggle: RowSelectionApi['toggle'] = (id, index, shiftKey) => {
    const leaves = !shiftKey ? groupLeaves(id) : undefined;
    if (leaves) {
      // A group selects or deselects all its rows, and anchors Shift-click ranges.
      selectionBase.setRows(leaves, untrack(() => checkState(id)) !== 'checked');
      if (index !== undefined) selectionBase.setAnchor(index);
      return;
    }
    if (untrack(() => selectDescendants) && !shiftKey && setTree(untrack(() => selectionBase.state), id, untrack(() => checkState(id)) !== 'checked')) return;
    selectionBase.toggle(id, index, shiftKey);
  };
  const handleRowClick: RowSelectionApi['handleRowClick'] = (id, index, event) => {
    const leaves = !event.shiftKey ? groupLeaves(id) : undefined;
    const mode = untrack(() => selectionMode);
    if (leaves && mode === 'multiple') {
      const additive = event.metaKey || event.ctrlKey;
      const base: SelectionState = additive ? untrack(() => selectionBase.state) : { mode: 'some', selectedIds: [] };
      selectionBase.setState(setRowsSelected(base, leaves, additive ? untrack(() => checkState(id)) !== 'checked' : true));
      selectionBase.setAnchor(index);
      return;
    }
    if (leaves) return; // single selection: a group isn't a row to select
    if (untrack(() => selectDescendants) && !event.shiftKey) {
      const additive = event.metaKey || event.ctrlKey;
      const base: SelectionState = additive ? untrack(() => selectionBase.state) : { mode: 'some', selectedIds: [] };
      if (setTree(base, id, additive ? untrack(() => checkState(id)) !== 'checked' : true)) return;
    }
    selectionBase.handleRowClick(id, index, event);
  };
  const selectionCount = $derived.by(() => {
    const t = treeState;
    const state = selectionBase.state;
    if (t) return selectedData(state).length;
    const totalRows = leafById.size;
    return countSelected(state, data.totalCount ?? (data.isServer ? undefined : totalRows));
  });
  const selection: DataGridInstance<TData>['selection'] = {
    get state() {
      return selectionBase.state;
    },
    isSelected: (id) => selectionBase.isSelected(id),
    toggle,
    handleRowClick,
    setRows: (ids, value) => selectionBase.setRows(ids, value),
    selectAllAcrossPages: () => selectionBase.selectAllAcrossPages(),
    clear: () => selectionBase.clear(),
    setState: (state) => selectionBase.setState(state),
    setAnchor: (index) => selectionBase.setAnchor(index),
    checkState,
    get count() {
      return selectionCount;
    },
    selectedRows: () => selectedData(selectionBase.state),
  };

  /* ------------------------------- actions ------------------------------- */

  const getColumnInfo = (id: string) => columnInfo.get(id);

  /* ------------------------------- editing ------------------------------- */

  const getAnyRow = (id: string): GridRow<TData> | undefined =>
    (table.getPrePaginatedRowModel().rowsById[id] ?? table.getCoreRowModel().rowsById[id]) as GridRow<TData> | undefined;
  const leafColumnIds = $derived([...columnInfo.values()].filter((c) => !c.isGroup).map((c) => c.id));
  const editing: EditingInternal<TData> = useCellEditing<TData>(() => ({
    store: overlay,
    getColumnInfo,
    columnIds: leafColumnIds,
    getRow: getAnyRow,
    getSourceRow: (id: string) => {
      const t = treeNow();
      if (t) {
        const node = t.nodeById.get(id);
        return { row: node, gone: node === undefined };
      }
      const rowId = untrack(() => getRowId);
      const server = serverGroupsNow();
      if (server) return { row: server.loadedRows().find((r, i) => rowId(r, i) === id), gone: false };
      if (untrack(() => opts().fetchPage || opts().dataSource)) return { row: undefined, gone: false };
      const row = untrack(() => rowsData).find((r, i) => rowId(r, i) === id);
      return { row, gone: row === undefined };
    },
    isGroupRow,
    isFiller: (original: TData) => !!treeNow()?.model.fillers.has(original),
    isServerNode,
    mode: opts().editMode ?? 'cell',
    onCellEdit: opts().onCellEdit,
    onCellsEdit: opts().onCellsEdit,
    locale,
    nextSeq,
    configHistory: configApi,
    getRangeContext: () =>
      untrack(() => {
        const rows = table.getRowModel().rows as GridRow<TData>[];
        // Same column positions as copy: range indexes without the system columns.
        const ordered = Object.entries(table.getCellSelectionColumnIndexes()).sort((x, y) => x[1] - y[1]);
        const dataCols = ordered.filter(([id]) => !isSystemColumn(id));
        const columnIds = dataCols.map(([id]) => id);
        let bounds: RangeContext<TData>['bounds'] = null;
        const merged = table.getSelectedCellCount() > 1 ? mergeBounds(table.getCellSelectionBounds()) : null;
        if (merged) {
          const min = dataCols.findIndex(([, i]) => i >= merged.minColumnIndex);
          let max = -1;
          dataCols.forEach(([, i], k) => {
            if (i <= merged.maxColumnIndex) max = k;
          });
          if (min !== -1 && max >= min) bounds = { ...merged, minColumnIndex: min, maxColumnIndex: max };
        }
        const f = table.getFocusedCell();
        const rowIndex = f ? rows.findIndex((r) => r.id === f.row.id) : -1;
        const columnIndex = f ? columnIds.indexOf(f.column.id) : -1;
        return {
          rows,
          columnIds,
          bounds,
          focused: rowIndex >= 0 && columnIndex >= 0 ? { rowIndex, columnIndex } : null,
          firstRowIndex: paginated && !isServer ? pageIndex * page.pageSize : 0,
        };
      }),
  }));
  clearEditRedo = () => editing.clearRedo();

  // The public layout API leaves out the config's own timeline: `history` merges it with edits.
  const publicConfigApi: GridConfigApi = {
    get config() {
      return configApi.config;
    },
    get defaultConfig() {
      return configApi.defaultConfig;
    },
    update: configApi.update,
    setConfig: configApi.setConfig,
    reset: configApi.reset,
    get hydrated() {
      return configApi.hydrated;
    },
  };
  const history: GridHistory = {
    undo: () => editing.undo(),
    redo: () => editing.redo(),
    get canUndo() {
      return editing.canUndo;
    },
    get canRedo() {
      return editing.canRedo;
    },
  };

  // Master-detail: forget panels of rows that are gone (client data) or no longer have a detail (`hasDetail` turned false), so a
  // row that comes back starts closed. Not while server data is reloading (a refresh replaces the rows but keeps their ids).
  $effect(() => {
    void baseData;
    const fetching = data.isFetching;
    const detail = renderDetail;
    const t = treeState;
    const e = expanded;
    const server = !!(fetchPage || dataSource);
    if (!detail || t || fetching || e === true) return;
    untrack(() => {
      const byId = table.getCoreRowModel().rowsById;
      // Server data only holds the loaded pages (and nothing after a failed refresh): a missing id isn't a gone row.
      const gone = new Set(Object.keys(e).filter((id) => (byId[id] ? !byId[id].getCanExpand() : !server)));
      if (gone.size) setExpanded((prev) => (prev === true ? prev : Object.fromEntries(Object.entries(prev).filter(([id]) => !gone.has(id)))));
    });
  });

  // Drop overlay entries once the data has the edited value (or something newer), or the row is gone.
  // Runs after the data changes, never during render.
  $effect(() => {
    void baseData;
    untrack(() => {
      if (overlay.isEmpty()) return;
      const stale: [string, string][] = [];
      const rebased: [string, string, OverlayEntry][] = [];
      overlay.forEach((rowId, columnId, entry) => {
        const row = getAnyRow(rowId);
        const reader = overlay.readers.get(columnId);
        if (!row || !reader) return void stale.push([rowId, columnId]);
        const source = reader(row.original, row.index);
        if (valuesEqual(source, entry.base)) return;
        // Still saving: the app wrote an older save's value. The newer edit stays on screen, based on the new source.
        if (entry.status === 'saving' && !valuesEqual(source, entry.value)) rebased.push([rowId, columnId, { ...entry, base: source }]);
        else stale.push([rowId, columnId]);
      });
      for (const [rowId, columnId] of stale) overlay.delete(rowId, columnId);
      for (const [rowId, columnId, entry] of rebased) overlay.set(rowId, columnId, entry);
    });
  });
  const getLabel = (id: string) => {
    const info = columnInfo.get(id);
    return (isRenamable(info) ? config.columnLabels?.[id] : undefined) ?? info?.label ?? id;
  };

  // React rebuilds `actions` when its inputs change. Here the readers (canMoveColumn, getPinSide, getAlign) read
  // tracked, so a template or $derived that calls them stays current; the mutating actions are `handler`s, so calling
  // one from an effect never subscribes it to what the action reads.
  const meta = (id: string) => columnInfo.get(id)?.meta ?? {};
  const canMove = (id: string) => meta(id).movable !== false && !meta(id).lockPosition;
  const sortByOrder = (ids: string[], order: string[]) => {
    const pos = new Map(order.map((c, i) => [c, i]));
    return [...ids].sort((a, b) => (pos.get(a) ?? 0) - (pos.get(b) ?? 0));
  };
  const indexNow = () => untrack(() => columnIndex);
  const pinSideOf = (id: string): PinSide | false => {
    const index = columnIndex;
    const node = index.get(getRootId(index, id));
    return node ? getPinSide(configApi.config.columnPinning, getLeafIds(node)) : false;
  };
  const pin = handler((id: string, side: PinSide | false) => {
    const index = indexNow();
    if (meta(getRootId(index, id)).pinnable === false) return;
    const c = configNow();
    const from = pinSideOf(id);
    if (from === side) return;
    const next = pinColumnInTree(untrack(() => tree), c.columnOrder, c.columnPinning, id, side);
    const root = index.get(getRootId(index, id));
    const ids = root ? getLeafIds(root) : [id];
    update((cfg) => ({ ...cfg, columnPinning: next }), { type: 'pin', columnIds: ids, from, to: side });
    callback('onColumnPinningChange')?.(next, { columnIds: ids, side });
  });
  const getAlign = (id: string) => ({
    ...getDefaultAlignment(columnInfo.get(id) ?? systemInfo.get(id)),
    ...configApi.config.alignment[id],
  });

  const actions: GridActions = {
    canMoveColumn: canMove,
    moveColumn: handler((activeId, overId) => {
      const c = configNow();
      const index = indexNow();
      const columnTree = untrack(() => tree);
      const a = index.get(activeId);
      const o = index.get(overId);
      if (!a || !o || !canMove(activeId)) return false;
      let pinning = c.columnPinning;
      let pinChange: { from: PinSide | false; to: PinSide | false } | null = null;
      // Top-level columns may cross pin zones; their pin state follows the drop target.
      if (a.parentId === null && o.parentId === null) {
        const from = getPinSide(pinning, getLeafIds(a));
        const to = getPinSide(pinning, getLeafIds(o));
        if (from !== to) {
          if (meta(activeId).pinnable === false) return false;
          pinning = pinColumnInTree(columnTree, c.columnOrder, pinning, activeId, to);
          pinChange = { from, to };
        }
      }
      const order = moveColumnInTree(columnTree, c.columnOrder, activeId, overId, {
        canMove,
        isLocked: (id) => !!meta(id).lockPosition,
      });
      if (!order) return false;
      pinning = { left: sortByOrder(pinning.left, order), right: sortByOrder(pinning.right, order) };
      const from = c.columnOrder.indexOf(getLeafIds(a)[0] ?? activeId);
      const to = order.indexOf(getLeafIds(a)[0] ?? activeId);
      update((cfg) => ({ ...cfg, columnOrder: order, columnPinning: pinning }), {
        type: 'order',
        columnId: activeId,
        from,
        to,
      });
      if (pinChange) {
        callback('onColumnPinningChange')?.(pinning, { columnIds: getLeafIds(a), side: pinChange.to });
      }
      callback('onColumnOrderChange')?.(order, { columnId: activeId });
      return true;
    }),
    pinColumn: pin,
    cyclePin: handler((id) => {
      const side = pinSideOf(id);
      pin(id, side === false ? 'left' : side === 'left' ? 'right' : false);
    }),
    getPinSide: pinSideOf,
    getAlign,
    setAlign: handler((id, target, align) => {
      const prev = getAlign(id);
      const key = target === 'cell' ? 'align' : 'headerAlign';
      if (prev[key] === align) return;
      update(
        (c) => ({ ...c, alignment: { ...c.alignment, [id]: { ...c.alignment[id], [key]: align } } }),
        { type: 'align', columnId: id, target, from: prev[key], to: align },
      );
    }),
    renameColumn: handler((id, label) => {
      const info = columnInfo.get(id);
      if (!isRenamable(info)) return;
      update((c) => setColumnLabel(c, id, label, info.label), {
        type: 'rename',
        columnId: id,
        from: config.columnLabels?.[id] ?? info.label,
        to: label?.trim() || info.label,
      });
    }),
    setVisibility: handler((ids, visible) => {
      const index = indexNow();
      const leafIds = ids.flatMap((id) => {
        const node = index.get(id);
        return node ? getLeafIds(node) : [id];
      });
      const hideable = leafIds.filter((id) => visible || meta(id).hideable !== false);
      setVisibilityConfig((prev) => {
        const next = { ...prev };
        for (const id of hideable) next[id] = visible;
        return next;
      });
    }),
    setColumnFilter: handler((id, value) =>
      setFiltersConfig((prev) => {
        const rest = prev.filter((f) => f.id !== id);
        return value === undefined ? rest : [...rest, { id, value }];
      })),
    clearFilters: handler(() => {
      update((c) => ({ ...c, columnFilters: [], globalFilter: '' }), { type: 'filter', columnId: null, value: undefined });
      callback('onFilterChange')?.([], '');
    }),
    setGlobalFilter: handler((value) => setGlobalFilterConfig(value)),
    setSorting: handler((next) => setSortingConfig(next)),
    toggleSidebar: handler((open) => {
      const next = open ?? !configNow().sidebarOpen;
      update((c) => ({ ...c, sidebarOpen: next }), { type: 'sidebar', open: next }, { history: false });
    }),
    setDensity: handler((density) => update((c) => ({ ...c, density }), { type: 'density', density })),
    setGrouping: handler((next) => setGroupingConfig(next)),
    setColumnSizes: handler((sizes) =>
      update((c) => ({ ...c, columnSizing: { ...c.columnSizing, ...sizes } }), {
        type: 'resize',
        columnIds: Object.keys(sizes),
      })),
    resetColumn: handler((id) => {
      const node = indexNow().get(id);
      const ids = node ? [...new Set([id, ...getLeafIds(node)])] : [id];
      update(
        (c) => {
          const sizing = { ...c.columnSizing };
          const visibility = { ...c.columnVisibility };
          const alignment = { ...c.alignment };
          for (const x of ids) {
            delete sizing[x];
            delete visibility[x];
            delete alignment[x];
          }
          return {
            ...ids.reduce((next, x) => setColumnLabel(next, x), c),
            columnSizing: sizing,
            columnVisibility: visibility,
            alignment,
            columnPinning: {
              left: c.columnPinning.left.filter((x) => !ids.includes(x)),
              right: c.columnPinning.right.filter((x) => !ids.includes(x)),
            },
          };
        },
        { type: 'reset', columnId: id },
      );
    }),
    resetColumns: handler(() => configApi.reset()),
  };

  /* -------------------------------- views -------------------------------- */

  const builtInViews = $derived(opts().views);
  const views = useViews(() => ({
    ...(builtInViews ? { builtIn: builtInViews } : {}),
    ...(storage ? { storage } : {}),
    storageKey,
    config,
    applyConfig: (c) => configApi.setConfig(c, 'view'),
    copySuffix: locale.copySuffix,
    normalize: (c) => sanitizeConfig(c, untrack(() => defaults)),
  }));

  const treeApi = $derived.by(() => {
    const t = treeState;
    if (!t) return null;
    return {
      ...t,
      expandAll: () =>
        setExpanded(
          Object.fromEntries(
            t.allIds
              .filter((id) => {
                const node = t.nodeById.get(id);
                return node !== undefined && (t.model.children.get(node)?.length ?? 0) > 0;
              })
              .map((id) => [id, true]),
          ),
        ),
      collapseAll: () => setExpanded({}),
    };
  });

  const setPagination = (next: Partial<PaginationState>) => {
    const s = untrack(() => page);
    const size = Math.max(1, next.pageSize ?? s.pageSize);
    // A new page size starts from the first page, unless a page was asked for too.
    const wanted = next.pageIndex ?? (size !== s.pageSize ? 0 : untrack(() => pageIndex));
    const count = size === s.pageSize ? untrack(() => pageCount) : undefined;
    const index = Math.max(0, count === undefined ? wanted : Math.min(wanted, count - 1));
    if (index === untrack(() => pageIndex) && size === s.pageSize) return;
    pageState = { ...s, pageIndex: index, pageSize: size };
  };
  // Reports page changes after they land, as React's effect does (not the first page).
  let lastPage: { pageIndex: number; pageSize: number } | undefined;
  $effect(() => {
    if (!paginated) return;
    const current = { pageIndex, pageSize: page.pageSize };
    untrack(() => {
      const prev = lastPage;
      lastPage = current;
      if (!prev || (prev.pageIndex === current.pageIndex && prev.pageSize === current.pageSize)) return;
      opts().onPaginationChange?.(current);
    });
  });
  const pagination = $derived<GridPaginationApi | null>(
    paginated
      ? {
          pageIndex,
          pageSize: page.pageSize,
          pageCount,
          rowCount: pageRowCount,
          canPreviousPage: pageIndex > 0,
          canNextPage: pageCount === undefined ? data.hasNextPage : pageIndex < pageCount - 1,
          setPagination,
        }
      : null,
  );

  return {
    table,
    get rows() {
      return pageRows;
    },
    get pagination() {
      return pagination;
    },
    get tree() {
      return treeApi;
    },
    get allRowIds() {
      return allRowIds;
    },
    isGroupRow,
    get groupingEnabled() {
      return groupingEnabled;
    },
    get grouped() {
      return grouped;
    },
    get serverGroups() {
      return serverGroups;
    },
    get config() {
      return config;
    },
    configApi: publicConfigApi,
    history,
    get columnTree() {
      return orderedTree;
    },
    get columnIndex() {
      return columnIndex;
    },
    getColumnInfo,
    getLabel,
    get data() {
      return data;
    },
    selection,
    actions,
    views,
    get locale() {
      return locale;
    },
    get options() {
      return opts();
    },
    editing,
  };
}
