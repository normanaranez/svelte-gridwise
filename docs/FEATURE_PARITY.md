# svelte-gridwise — Feature Parity Inventory

Source of truth: `react-gridwise/packages/datagrid` (`@gridwise/react` **4.7.1**, commit **`aed373c`**), read on 2026-12-22.
The pin moved to **4.16.0** (commit `c33b8fa`) on 2026-12-30: everything React added in between was already ported, release
by release, and every React test has a twin. The counts below are those of the first inventory.
Cross-checked against `vue-gridwise` (`@gridwise/vue` 2.7.1, commit `f1723be`, `docs/FEATURE_PARITY.md`) after this
inventory was built from React. The mechanical tables (props, ref, meta, instance members, source files, tests, e2e,
pages, examples) were generated from React's source at the pinned commit; everything else was read by hand.

Status legend: `☐ todo` · `◐ in progress` · `☑ done + tested` · `⚠ needs decision` (none open; see `DECISIONS.md`) · `⛔ blocked` (reason given).
A row is ticked only when a test covers it (CLAUDE.md, rule 12).

## Scope at a glance

| Category | Rows | Source |
| --- | --- | --- |
| Exports (main, headless, svelte-query, CSS and package) | 36 | §1 |
| `<DataGrid>` props | 87 | §2.1 |
| Ref members (`DataGridRef`) | 31 | §2.2 |
| Column meta fields | 25 | §2.3 |
| Column renderers | 2 | §2.4 |
| `CellEditorProps` members | 10 | §2.5 |
| Theme provider props | 4 | §2.6 |
| Headless API members (instance, actions, data, editing, pagination, history) | 74 | §3.1–3.6 |
| Option-object members (hotkeys, sidebar, toolbar, tree) | 21 | §3.7 |
| Contexts | 3 | §3.8 |
| Locale key groups (164 keys) | 20 | §4 |
| CSS variables | 29 | §5.1 |
| `classNames` slots | 16 | §5.2 |
| Stylesheet, classes, data attributes | 8 | §5.3 |
| Hotkeys: configurable / navigation / other keys | 18 / 18 / 7 | §6 |
| Feature behaviours | 38 | §7 |
| Source files | 108 | §8 |
| Test files (816 tests) + 2 helpers | 56 | §9 |
| E2E specs (103 tests) + helpers | 26 | §10 |
| Docs pages | 47 | §11 |
| Examples + support files | 62 + 3 (+ 3 Svelte-only component files) | §12 |
| Docs shell, scripts and brand files, site items | 50 + 8 | §13 |

> Counts of tests are static (`it(` / `test(` calls). A few specs generate tests in loops (`a11y`, `visual`), so the
> runtime count is higher; each twin must match React's runtime count, checked when the spec is ported.

---

## 1. Public exports

### 1.1 Main entry `.` (React `src/index.ts` → `src/index.ts`)

| Export | Kind | React file | Svelte target | Svelte form | Status |
| --- | --- | --- | --- | --- | --- |
| `DataGrid` | component | `src/DataGrid.tsx` | `src/DataGrid.svelte` | generic component (`generics="TData extends RowData"`) | ☑ done + tested (`DataGrid.test.ts`) |
| `useDataGrid` | hook | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | **`createDataGrid`** (D1) | ☑ done + tested (createDataGrid; publicSurface, EditingCore, selectionPerf, HeadlessHistory, ssr/headless) |
| `DataGridInstance`, `GridActions`, `DataState`, `UseDataGridOptions` | types | `src/core/useDataGrid.ts` | same file | same names (Q4: React's names kept) | ☑ done + tested (publicTypes) |
| `GridConfigApi`, `UpdateOptions`, `ColumnNode`, `ColumnInfo`, `RowSelectionApi`, `TreeState`, `ServerGroupsApi`, `ServerNode`, `ViewsApi`, `InfiniteStatus`, `DataQuery`, `MigrateFn` | types | `src/publicTypes.ts` | `src/publicTypes.ts` (byte-identical) | same | ☑ done + tested (publicSurface type imports) |
| `DataGridThemeProvider` | component | `src/theme/ThemeProvider.tsx` | `src/theme/ThemeProvider.svelte` | component with `children` snippet | ☑ done + tested (`ThemeProvider.test.ts`, `ssr/theming.test.ts`, `publicSurface`, `entries`, `types/svelteProps`, `test:pack` kit app) |
| `themes`, `defaultTheme`, `materialTheme`, `antdTheme`, `bootstrapTheme`, `chakraTheme`, `shadcnTheme` | theme presets | `src/theme/presets/*` | same (byte-identical) | same | ☑ done + tested |
| `ThemeName` | type | `src/theme/presets/index.ts` | same | same | ☑ done + tested (`entryExports.test.ts`) |
| `defaultDensity` | constant | `src/theme/tokens.ts` | same | same | ☑ done + tested |
| `GridTokens`, `DensityTokens`, `ThemeOverrides` | types | `src/theme/tokens.ts` | same | same | ☑ done + tested (`entryExports.test.ts`) |
| `en` | locale | `src/features/i18n/locales/en.ts` | same (byte-identical) | same | ☑ done + tested |
| `de`, `fr`, `es`, `ja`, `ar` | locales | `@gridwise/core` | `@gridwise/core` | same | ☑ done + tested (`Locales.test.ts`) |
| `mergeLocale` | function | `src/features/i18n/LocaleProvider.tsx` | `src/features/i18n/LocaleProvider.ts` (D22) | same | ☑ done + tested |
| `localStorageAdapter`, `sessionStorageAdapter`, `noopStorageAdapter`, `memoryStorageAdapter` | storage | `src/features/persistence/storageAdapters.ts` | same (byte-identical) | same | ☑ done (`Persistence.test.ts` with `memoryStorageAdapter`; the Phase 3 `views`/`useGridConfig` twins) |
| `CONFIG_VERSION`, `configsEqual` | config | `src/features/persistence/config.ts` | same (byte-identical) | same | ☑ done + tested |
| `defaultHotkeys` | constant | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` (D22) | same value | ☑ done + tested |
| `aggregations` | constant | `src/features/grouping/aggregations.ts` | same (byte-identical) | same | ☑ done + tested |
| `TextFilterValue`, `NumberFilterValue`, `DateFilterValue`, `SetFilterValue`, `ColumnFilterValue` | types | `src/features/filter/filterFns.ts` | same (byte-identical) | same | ☑ done + tested (`entryExports.test.ts`) |
| `matchFilter` | function | `src/features/filter/filterFns.ts` | same | same | ☑ done + tested |
| `TREE_COLUMN_ID` | constant `'dg-tree'` | `src/features/tree/treeData.ts` | same (byte-identical) | same | ☑ done + tested |
| every type of `types.ts` (`export type *`) | types | `src/types.ts` | `src/types.ts` (drift `patch`) | same names and shapes; only `ReactNode`→`Snippet`, `ComponentType`→`Component`, `React.MouseEvent`→`MouseEvent`, TanStack types from `@tanstack/svelte-table` | ☑ done + tested |

### 1.2 Headless entry `./headless` (React `src/headless.ts`, byte-identical copy)

| Export | React file | Svelte target | Status |
| --- | --- | --- | --- |
| `useDataGrid` (→ `createDataGrid`, D1) + `DataGridInstance`, `GridActions`, `DataState`, `UseDataGridOptions` + `publicTypes` | `src/headless.ts` | `src/headless.ts` (patch only if D1 renames) | ☑ done + tested (drift patch; publicSurface) |
| `matchFilter`, `matchText`, `matchNumber`, `matchDate`, `matchSet`, `matchGlobal` + every `filterFns` type | `src/features/filter/filterFns.ts` | same | ☑ done + tested (`entryExports.test.ts` (headless keys); `filterFns.test.ts`) |
| `isRowSelected`, `toggleRow`, `setRowsSelected`, `selectAllAcrossPages`, `countSelected` | `src/features/selection/useRowSelection.ts` | `useRowSelection.ts` (pure helpers kept in the same module, as React) | ☑ done + tested (selection twin) |
| `toTsv`, `parseTsv` | `src/features/range/clipboard.ts` | same | ☑ done + tested (`entryExports.test.ts`; `clipboard.test.ts`) |
| `toCsv` | `src/features/export/exportCsv.ts` | same | ☑ done + tested (`entryExports.test.ts`; `export.test.ts`) |
| `configsEqual`, `CONFIG_VERSION`, 4 storage adapters, `en`, `TREE_COLUMN_ID`, `types.ts` | as above | same | ☑ done + tested (`entryExports.test.ts` (headless keys)) |
| No helpers deprecated in 0.5 are exported (`publicSurface.test`) | `tests/unit/publicSurface.test.ts` | same assertion | ☑ done + tested |

### 1.3 `./react-query` → `./svelte-query`

| Export / behaviour | React file | Svelte target | Status |
| --- | --- | --- | --- |
| `useGridInfiniteQuery(options)` → `{ dataSource, gridProps, query }` | `src/reactQuery.ts` | `src/svelteQuery.svelte.ts`: **`createGridInfiniteQuery`** (D1) on `@tanstack/svelte-query` 6 (`createInfiniteQuery(() => options)`) | ☑ done + tested (SvelteQueryAdapter, publicTypes) |
| `UseGridInfiniteQueryOptions` (`queryKey`, `fetchPage`, `pageSize` = 100, `staleTime`), `GridInfiniteQuery` | `src/reactQuery.ts` | same names; `queryKey` may be a getter | ☑ done + tested (SvelteQueryAdapter, publicTypes) |
| Query key `[...queryKey, query]`; cursor → page map; `fetchNextPage` guarded by `hasNextPage && !isFetchingNextPage`; `retry` refetches; `totalCount` from the last page | `src/reactQuery.ts` | same | ☑ done + tested (SvelteQueryAdapter, publicTypes) |
| Optional peer `@tanstack/svelte-query` (`>=6.0.0`), needs `QueryClientProvider` | `package.json` | `package.json` | ☑ done + tested |

### 1.4 CSS and package metadata

| Item | React | Svelte target | Status |
| --- | --- | --- | --- |
| `./styles.css` | `@gridwise/react/styles.css` (Tailwind v4 CLI, `src/styles.css`) | `@gridwise/svelte/styles.css`, same source, `@source` scans `.svelte` | ☑ done + tested (`packageManifest.test.ts` 'exports each entry…' (`./styles.css`); `buildOutput.test.ts` 'ships compiled CSS only…', "ships React's grid stylesheet…", 'ships a rule for every Tailwind class the markup uses' (the `@source` scan reaches `.svelte`); `test:pack` imports it in a fresh Vite and SvelteKit app) |
| `./package.json` export | yes | yes | ☑ done + tested |
| `svelte` export condition and shipped `.svelte` files | n/a | `@sveltejs/package` output: `types`, `svelte`, `default` conditions | ☑ done + tested |
| ESM only, `sideEffects: ["**/*.css"]` | yes | same | ☑ done + tested |
| `repository` / `bugs` / `homepage` | react-gridwise URLs | `github.com/normanaranez/svelte-gridwise`, `normanaranez.github.io/svelte-gridwise/` | ☑ done + tested |
| Peer `svelte` | `react >=18` | `svelte ^5.56.0` (oldest compiler that accepts the shipped components' declaration tags; DECISIONS "Dependencies") | ☑ done + tested |

---

## 2. Component API

### 2.1 `<DataGrid>` props (`DataGridProps<TData>`)

Every React prop keeps its name, type, default and JSDoc. Callbacks stay `onX` callback props with React's
arguments (no `createEventDispatcher`). `ReactNode` and render-prop members become snippets.

| Prop | React type | Req | Default | Svelte form | Svelte target | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `columns` | `ReadonlyArray<GridColumnDef<TData>>` | ✔ |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`DataGrid.test.ts`) |
| `data` | `ReadonlyArray<TData>` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`DataGrid.test.ts`, `Virtualization.test.ts`) |
| `fetchPage` | `FetchPage<TData>` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`Pagination.test.ts`, `InfiniteCursor.test.ts`, `ServerGrouping.test.ts`, `PaginationUi.test.ts`) |
| `dataSource` | `ExternalDataSource<TData>` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`PublicProps.test.ts` (rows, next page, error + Retry, loading); `ReactQueryAdapter.test.ts`) |
| `fetchAllForExport` | `(params: FetchAllParams) => Promise<TData[]>` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`Export.test.ts`: params, progress, cancel, rows) |
| `getFilterOptions` | `( columnId: string, context: { signal: AbortSignal; columnFilters: FilterItem[]; globalFilter: string }, ) => Promise<string[]> \| string[]` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`ApiRenames.test.ts`: getFilterOptions context, and stays current) |
| `pageSize` | `number` |  | 100 (25 with `pagination`) | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`Pagination.test.ts`) |
| `pagination` | `boolean` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`Pagination.test.ts`) |
| `pageSizeOptions` | `number[]` |  | [10, 25, 50, 100] | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`Pagination.test.ts`, `PaginationUi.test.ts`) |
| `onPaginationChange` | `(state: PaginationState) => void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done + tested (`Pagination.test.ts`) |
| `pinnedTopRows` | `TData[]` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`PinnedRows.test.ts`, `PinnedRowsUi.test.ts`) |
| `pinnedBottomRows` | `TData[]` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`PinnedRows.test.ts`, `PinnedRowsUi.test.ts`) |
| `cellContextMenu` | `boolean` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done (`CellMenu.test.ts` 11/11, `Menus.test.ts`, `Export.test.ts`) |
| `rowDrag` | `boolean` |  | false | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`RowDrag.test.ts`, `RowDragUi.test.ts`) |
| `onRowDrop` | `(event: RowDropEvent<TData>) => void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done + tested (`RowDrag.test.ts`) |
| `canDropRow` | `BivariantFn<[event: RowDropEvent<TData>], boolean>` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`RowDrag.test.ts`, `RowDragUi.test.ts` pointer) |
| `fillHandle` | `boolean \| 'series'` |  | false | prop, same name and default | `src/DataGrid.svelte` | ☑ done (`FillHandle.test.ts`; `EditingUi.test.ts` class slot) |
| `loadMoreThreshold` | `number` |  | 10 | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`ApiRenames.test.ts`) |
| `getRowId` | `(row: TData, index: number) => string` | ✔ |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`DataGridBehaviour.test.ts` (CellErrorBoundary)) |
| `manualSorting` | `boolean` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `manualFiltering` | `boolean` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `rowHeight` | `number` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`Virtualization.test.ts`) |
| `dynamicRowHeight` | `boolean` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`PublicProps.test.ts`; measuring: `Virtualization.test.ts`) |
| `overscan` | `number` |  | 8 | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `columnOverscan` | `number` |  | 2 | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `height` | `number \| string` |  | 480 | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `width` | `number \| string` |  | '100%' | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`DataGrid.test.ts`) |
| `fitColumns` | `boolean` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`FitColumns.test.ts`: first render, hidden column, no undo step; refit on a window resize: `e2e/fit-columns.spec.ts`; scrollbar room and high-DPI floor: `e2e/fit-scrollbars.spec.ts`) |
| `defaultColumn` | `Partial<GridColumnDef<TData>>` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `columnRenaming` | `boolean` |  | false | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`ColumnRename.test.ts`) |
| `selectionMode` | `SelectionMode` |  | 'none' | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`Selection.test.ts`) |
| `checkboxSelection` | `boolean` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`Selection.test.ts` unset vs `false`, single with `true`) |
| `isRowSelectable` | `(row: TData) => boolean` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`Selection.test.ts`) |
| `cellSelection` | `boolean` |  | true | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`ApiRenames.test.ts`, `Selection.test.ts`) |
| `copyHeaders` | `boolean` |  | false | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`Selection.test.ts`) |
| `floatingFilters` | `boolean` |  | false | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`Filters.test.ts` floating filters) |
| `filterConditions` | `1 \| 2` |  | 1 | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`FilterConditions.test.ts`, e2e `filter-conditions.spec.ts`) |
| `dateFilterPresets` | `DateFilterPreset[]` |  | `['today', 'last7Days', 'thisMonth']` | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`DatePresets.test.ts`, e2e `date-presets.spec.ts`) |
| `exportDefaults` | `Partial<ExportOptions>` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`ExportOptions.test.ts`, e2e `export-options.spec.ts`) |
| `showToolbar` | `boolean` |  | true | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`Toolbar.test.ts`) |
| `toolbarControls` | `ToolbarControls` |  | { search: true } | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`ToolbarControls.test.ts` 5/5; export: `Export.test.ts`; shortcuts button and title hints: `ShortcutsDialog.test.ts`) |
| `theme` | `ThemeInput` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`PublicProps.test.ts` (CSS variables per colour mode, `data-dg-theme`)) |
| `colorMode` | `ColorMode` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`ssr.test.ts`, `PublicProps.test.ts`) |
| `locale` | `Partial<GridLocale>` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`ServerGrouping.test.ts`, `CellEditing.test.ts`) |
| `dir` | `'ltr' \| 'rtl'` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`DataGridBehaviour.test.ts` (RTL)) |
| `classNames` | `Partial<Record<ClassNameSlot, string>>` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`ClassNames.test.ts`, `PublicProps.test.ts` and each feature's tests) |
| `sidebar` | `SidebarOptions` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`SidebarTabs.test.ts`, `Sidebar.test.ts`, `ExternalControls.test.ts`) |
| `initialConfig` | `Partial<GridConfig>` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done (`Persistence.test.ts`: 'initialConfig sets the starting layout…', 'resetConfig restores initialConfig…') |
| `config` | `GridConfigInput` |  |  | prop + `bind:config` (Q1) | `src/DataGrid.svelte` | ☑ done (the controlled `config` prop as React's: `PublicProps.test.ts` 'controlled config', `useGridConfig.test.ts`, `BindConfig.test.ts` 'config without bind:' › 'shows only what the app applies, as in React: a refused change is not shown, an applied one is', `BindConfigMount.test.ts` 'a plain props object keeps config controlled: …' (and 'a $state props object binds config: …' pins Svelte's `mount()` binding, Q1); `bind:config`: `BindConfig.test.ts` (12), `ssr/bindConfig.test.ts` (2), `unit/buildOutput.test.ts` 'declares config as the one bindable prop…', `types/svelteProps.test.ts` 'config is bindable…' and svelte-check on `fixtures/BindConfigHost.svelte`) |
| `onConfigChange` | `(config: GridConfig, change: ConfigChangeMeta) => void` |  |  | callback prop, same name and args; also fires with `bind:config`, after the binding has the same config | `src/DataGrid.svelte` | ☑ done (`Persistence.test.ts`: '…onConfigChange reports a change with its source'; `useGridConfig.test.ts`; with `bind:config`: `BindConfig.test.ts` 'the bound value is the config onConfigChange receives, once per change') |
| `storage` | `StorageAdapter` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done (`Persistence.test.ts`: sync and async adapters, the React-stored config) |
| `storageKey` | `string` |  | 'datagrid' | prop, same name and default | `src/DataGrid.svelte` | ☑ done (`Persistence.test.ts`: 'saves the layout under <storageKey>:config…', '…<storageKey>:views') |
| `configVersion` | `number` |  | 1 | prop, same name and default | `src/DataGrid.svelte` | ☑ done (`Persistence.test.ts`: 'runs migrate on a config stored under an older configVersion') |
| `migrate` | `(config: Record<string, unknown>, fromVersion: number) => Partial<GridConfig>` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`Persistence.test.ts`) |
| `views` | `GridView[]` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done (`ViewsPanel.test.ts`: 'built-in views can be duplicated…'; `SidebarTabs.test.ts` Views button) |
| `hotkeys` | `HotkeysOptions` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (registered in group 8 with the editing keys: `useGridHotkeys` attachments, D36; every action but paste, `bindings`, `null`, `enabled: false`, navigation keys and isolation: `Hotkeys.test.ts`; paste, which takes only `null`: `PasteClear.test.ts`) |
| `onRowClick` | `(row: GridRow<TData>, event: React.MouseEvent<HTMLElement>) => void` |  |  | callback prop, same args (`MouseEvent` for `React.MouseEvent`) | `src/DataGrid.svelte` | ☑ done + tested (`Selection.test.ts`) |
| `onRowDoubleClick` | `(row: GridRow<TData>, event: React.MouseEvent<HTMLElement>) => void` |  |  | callback prop, same args (`MouseEvent` for `React.MouseEvent`) | `src/DataGrid.svelte` | ☑ done + tested (`MasterDetail.test.ts`) |
| `onCellClick` | `(params: CellEventParams<TData>) => void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done + tested (`Selection.test.ts`) |
| `onCellContextMenu` | `(params: CellEventParams<TData>) => void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done + tested (`CellMenu.test.ts` onCellContextMenu still fires) |
| `onSortChange` | `(sorting: SortItem[]) => void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done + tested (`DataGridBehaviour.test.ts` sorting block) |
| `onFilterChange` | `(filters: FilterItem[], globalFilter: string) => void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done + tested (`DataGridBehaviour.test.ts` global search) |
| `onColumnOrderChange` | `(columnOrder: string[], meta: { columnId: string }) => void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done + tested (`ApiRenames.test.ts`) |
| `onColumnSizingChange` | `(columnSizing: Record<string, number>) => void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done + tested (`ApiRenames.test.ts`, `Resizing.test.ts` drag) |
| `onColumnPinningChange` | `( columnPinning: { left: string[]; right: string[] }, meta: { columnIds: string[]; side: PinSide \| false }, ) => void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done + tested (`ApiRenames.test.ts`) |
| `onColumnVisibilityChange` | `(visibility: Record<string, boolean>) => void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `onSelectionChange` | `(selection: SelectionState, selectedRows: TData[]) => void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done + tested (`Selection.test.ts`) |
| `onScrollEnd` | `() => void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done + tested (`PaginationUi.test.ts`) |
| `onExport` | `(options: ExportOptions) => void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done + tested (`Export.test.ts`: options with the resolved scope; not called when cancelled) |
| `onRenderError` | `(error: unknown, info: { rowId: string; columnId: string }) => void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done + tested (`DataGridBehaviour.test.ts`) |
| `getContextMenuItems` | `(params: ContextMenuParams<TData>) => ContextMenuItem[]` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`CellMenu.test.ts` kind cell, `Menus.test.ts` kind header, `MenuCallbacks.svelte.test.ts`) |
| `emptyState` | `ReactNode` |  |  | snippet prop `emptyState?: Snippet` (`Snippet` or string, Q2) | `src/DataGrid.svelte` | ☑ done + tested (`DataGridBehaviour.test.ts`; string form: `svelteProps.test.ts`) |
| `loadingState` | `ReactNode` |  |  | snippet prop `loadingState?: Snippet` (`Snippet` or string, Q2) | `src/DataGrid.svelte` | ☑ done + tested (`PublicProps.test.ts` (string and snippet)) |
| `errorState` | `(error: unknown, retry: () => void) => ReactNode` |  |  | snippet prop `errorState?: Snippet<[error: unknown, retry: () => void]>` | `src/DataGrid.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `toolbar` | `(defaultToolbar: ReactNode) => ReactNode` |  |  | snippet prop `toolbar?: Snippet<[defaultToolbar: Snippet]>` | `src/DataGrid.svelte` | ☑ done + tested (`Toolbar.test.ts` wraps the default toolbar) |
| `onCellEdit` | `(params: CellEditParams<TData>) => Promise<void> \| void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done (`CellEditing.test.ts`, `RowEditing.test.ts`, `EditingReviewFixes.test.ts`) |
| `onCellsEdit` | `(edits: CellEditParams<TData>[]) => Promise<void> \| void` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done (`PasteClear.test.ts`, `FillHandle.test.ts`) |
| `editMode` | `'cell' \| 'row'` |  | 'cell' | prop, same name and default | `src/DataGrid.svelte` | ☑ done (`RowEditing.test.ts` 11/11) |
| `renderDetail` | `(row: GridRow<TData>) => ReactNode` |  |  | snippet prop `renderDetail?: Snippet<[row: GridRow<TData>]>` | `src/DataGrid.svelte` | ☑ done (`MasterDetail.test.ts` 26/26, `MasterDetailUi.test.ts`) |
| `hasDetail` | `BivariantFn<[row: TData], boolean>` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done (`MasterDetail.test.ts` 'rows without a detail…', 'a panel closes when its row stops having a detail'; `MasterDetailUi.test.ts`) |
| `detailHeight` | `'auto' \| number` |  | 'auto' | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (fixed height: `MasterDetailUi.test.ts`; `auto` is the measured row, which pushes the rows below down in a real browser: `e2e/master-detail.spec.ts`) |
| `detailExpandMode` | `'single' \| 'multiple'` |  | 'multiple' | prop, same name and default | `src/DataGrid.svelte` | ☑ done (`MasterDetail.test.ts` 'single mode closes the open panel from every entry point', `ApiRenames.test.ts`) |
| `onDetailExpandedChange` | `BivariantFn<[row: TData, expanded: boolean], void>` |  |  | callback prop, same name and args | `src/DataGrid.svelte` | ☑ done (`MasterDetail.test.ts`, `ApiRenames.test.ts`) |
| `showGroupPanel` | `boolean` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done (`RowGrouping.test.ts`: group panel, header menu and sidebar 'Group by') |
| `groupPanelSize` | `'small' \| 'medium' \| 'large'` |  | 'small' | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`RowGrouping.test.ts`) |
| `groupPanelHeight` | `number` |  | 40 | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`RowGrouping.test.ts`) |
| `showFooterTotals` | `boolean` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done (`ServerGrouping.test.ts` 'footer combines top-level aggregates…'; `ColumnColors.test.ts`; pinned bottom rows join it with group 13) |
| `showSelectionSummary` | `boolean` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`SelectionSummary.test.ts`, e2e `sums up the selected cells`) |
| `fetchGroups` | `FetchGroups` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done (`ServerGrouping.test.ts` 36/36) |
| `groupDefaultExpanded` | `number` |  |  | prop, same name and default | `src/DataGrid.svelte` | ☑ done + tested (`RowGrouping.test.ts`) |
| `treeData` | `TreeDataOptions<TData>` |  |  | prop; `column.renderLabel` is `Snippet<[row, label: string]>` | `src/DataGrid.svelte` | ☑ done (`TreeData.test.ts` 9/9: the three input styles; `TreeDataUi.test.ts`: `renderLabel` snippet, column options, `isOpenByDefault`, `excludeChildrenWhenFiltering`, `selectDescendants`) |
| `aria-label` | `string` |  |  | prop `'aria-label'` (destructured as `ariaLabel`) | `src/DataGrid.svelte` | ☑ done + tested (`MasterDetail.test.ts`) |

### 2.2 Imperative API (`DataGridRef<TData>`)

React: `forwardRef` + `useImperativeHandle`. Svelte (D2): members exported from `DataGrid.svelte`, reached through
`bind:this`, typed as `DataGridRef<TData>`.

| Member | Signature | Description | Svelte form (via `bind:this`) | Svelte target | Status |
| --- | --- | --- | --- | --- | --- |
| `getConfig` | `() => GridConfig` | Returns the current layout. | `export function getConfig` | `src/DataGrid.svelte` | ☑ done (`ExternalControls.test.ts`, `Persistence.test.ts`) |
| `setConfig` | `(config: Partial<GridConfig>) => void` | Applies the given layout fields; the others stay as they are. Can be undone. | `export function setConfig` | `src/DataGrid.svelte` | ☑ done (`ExternalControls.test.ts`: 'ref.views saves the layout…'; `Persistence.test.ts`) |
| `resetConfig` | `() => void` | Restores the starting layout (`initialConfig` and the column definitions). The sidebar stays open or closed. Can be undone. | `export function resetConfig` | `src/DataGrid.svelte` | ☑ done (`Persistence.test.ts`: 'resetConfig restores initialConfig and can be undone') |
| `exportConfig` | `() => string` | Returns the current layout as a JSON string, e.g. to download or share. | `export function exportConfig` | `src/DataGrid.svelte` | ☑ done (`Persistence.test.ts`: 'exportConfig and importConfig round-trip the layout…') |
| `importConfig` | `(json: string) => void` | Applies a layout from `exportConfig` JSON. Invalid JSON is ignored. | `export function importConfig` | `src/DataGrid.svelte` | ☑ done (`Persistence.test.ts`: round trip and invalid JSON; `NumberDateFilters.test.ts`) |
| `undo` | `() => void` | Undoes the latest edit or layout change. | `export function undo` | `src/DataGrid.svelte` | ☑ done + tested (`HeadlessHistory.test.ts` ref block) |
| `redo` | `() => void` | Redoes the latest undone step. | `export function redo` | `src/DataGrid.svelte` | ☑ done + tested (`EditUndo.test.ts`) |
| `canUndo` | `() => boolean` | Whether `undo` has a step to undo, as of the last render (call it after React has re-rendered). | `export function canUndo` | `src/DataGrid.svelte` | ☑ done + tested (`HeadlessHistory.test.ts`, `FitColumns.test.ts`); always current, unlike React's last-render value |
| `canRedo` | `() => boolean` | Whether `redo` has a step to redo, as of the last render. | `export function canRedo` | `src/DataGrid.svelte` | ☑ done + tested (`HeadlessHistory.test.ts`) |
| `getSelectedRows` | `() => TData[]` | Returns the selected rows' data. With server data, only the loaded rows. | `export function getSelectedRows` | `src/DataGrid.svelte` | ☑ done + tested (`ApiRenames.test.ts`, `Selection.test.ts`) |
| `getSelectionState` | `() => SelectionState` | Returns the selection by row id; `mode: 'all'` means every row except `excludedIds`. | `export function getSelectionState` | `src/DataGrid.svelte` | ☑ done + tested (`Selection.test.ts`) |
| `clearSelection` | `() => void` | Deselects every row. | `export function clearSelection` | `src/DataGrid.svelte` | ☑ done + tested (`Selection.test.ts`) |
| `selectAll` | `(options?: { acrossPages?: boolean }) => void` | Selects every row. `acrossPages` (server data) selects rows that aren't loaded yet too. | `export function selectAll` | `src/DataGrid.svelte` | ☑ done + tested (`ApiRenames.test.ts`, `Selection.test.ts` across pages) |
| `exportData` | `(options: ExportOptions) => Promise<void>` | Downloads a CSV or Excel file. Resolves when the file is written. | `export function exportData` | `src/DataGrid.svelte` | ☑ done + tested (`Export.test.ts`: csv, xlsx, scope, fileName, includeHeaders) |
| `copySelection` | `() => Promise<string>` | Copies the selected cell range, or else the selected rows, or else the focused cell, as tab-separated text. Resolves with the copied text (empty when there was nothing to copy). | `export function copySelection` | `src/DataGrid.svelte` | ☑ done + tested (`CellMenu.test.ts` ref.copySelection, `Selection.test.ts`) |
| `autosizeColumns` | `(columnIds?: string[]) => void` | Fits columns to their content. Default: every resizable column. | `export function autosizeColumns` | `src/DataGrid.svelte` | ☑ done + tested (`Resizing.test.ts`: the ref with and without ids, and double-click) |
| `sizeColumnsToFit` | `() => void` | Sizes the visible columns to fill the grid's width, as `fitColumns` does (records an undo step). | `export function sizeColumnsToFit` | `src/DataGrid.svelte` | ☑ done + tested (`FitColumns.test.ts`; undo step in `Resizing.test.ts`) |
| `setSearch` | `(text: string) => void` | Searches all columns, like the toolbar's search box (which shows the same text). An empty string clears it. | `export function setSearch` | `src/DataGrid.svelte` | ☑ done + tested (`ExternalControls.test.ts`) |
| `openSidebar` | `(tab?: SidebarTab) => void` | Opens the sidebar on a panel. Without `tab`, it opens on the last panel shown; a tab the sidebar doesn't show opens the first one. Does nothing when the sidebar is turned off (`sidebar.enabled`). | `export function openSidebar` | `src/DataGrid.svelte` | ☑ done + tested (`ExternalControls.test.ts`, `Sidebar.test.ts`) |
| `closeSidebar` | `() => void` | Closes the sidebar. | `export function closeSidebar` | `src/DataGrid.svelte` | ☑ done + tested (`ExternalControls.test.ts`) |
| `openShortcuts` | `() => void` | Opens the keyboard shortcuts dialog. | `export function openShortcuts` | `src/DataGrid.svelte` | ☑ done + tested (`ExternalControls.test.ts`, `ShortcutsDialog.test.ts`; commits at once, as `views` does) |
| `views` | `ViewsApi` | Saved views: the list and the current view (`state`, `activeView`, `modified`) and actions (`apply`, `saveAsNew`, `saveActive`, `rename`, `duplicate`, `remove`, `setDefault`, `clearActive`). Read it again after a change; it reflects the latest render. | `export const views` (live object) | `src/DataGrid.svelte` | ☑ done (`ExternalControls.test.ts`: 'ref.views saves…', 'ref.views is live…'; `ViewsTracking.svelte.test.ts`; D35) |
| `setPagination` | `(next: Partial<PaginationState>) => void` | Pagination: goes to a page and/or changes the page size. | `export function setPagination` | `src/DataGrid.svelte` | ☑ done + tested (`Pagination.test.ts`; type pinned in `DataGridRefExports.test.ts`) |
| `scrollToRow` | `(index: number) => void` | Scrolls so the row at this display index is at the top. | `export function scrollToRow` | `src/DataGrid.svelte` | ☑ done + tested (`PaginationUi.test.ts`) |
| `refresh` | `() => void` | Server data: reloads the rows from the first page. Does nothing for client data. | `export function refresh` | `src/DataGrid.svelte` | ☑ done + tested (`EditingDataModes.test.ts`) |
| `focus` | `() => void` | Moves keyboard focus to the grid. | `export function focus` | `src/DataGrid.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `expandAll` | `() => void` | Opens every row group, tree parent, or detail panel (`detailExpandMode: 'multiple'` only). | `export function expandAll` | `src/DataGrid.svelte` | ☑ done (tree data: `TreeData.test.ts`, `EditingDataModes.test.ts`; row groups: `ApiRenames.test.ts`, `RowGrouping.test.ts`; detail panels: `MasterDetail.test.ts`) |
| `collapseAll` | `() => void` | Closes every row group, tree parent, or detail panel. | `export function collapseAll` | `src/DataGrid.svelte` | ☑ done (tree data: `TreeData.test.ts`; row groups: `ApiRenames.test.ts`; detail panels: `MasterDetail.test.ts`) |
| `setDetailExpanded` | `(rowId: string, expanded: boolean) => void` | Master-detail: opens or closes a row's detail panel. Respects `hasDetail` and `detailExpandMode`. | `export function setDetailExpanded` | `src/DataGrid.svelte` | ☑ done (`MasterDetail.test.ts`, `MasterDetailUi.test.ts`; `DataGridRefExports.test.ts` pins the type) |
| `startEditing` | `(rowId: string, columnId: string) => void` | Opens the editor on a cell (cell mode) or on the cell's row (row mode). No-op when the cell isn't editable. | `export function startEditing` | `src/DataGrid.svelte` | ☑ done (`CellEditing.test.ts`: 'ref.startEditing and ref.stopEditing…') |
| `stopEditing` | `(options?: { cancel?: boolean }) => void` | Closes the open editor: commits by default, or discards with `{ cancel: true }`. | `export function stopEditing` | `src/DataGrid.svelte` | ☑ done (`CellEditing.test.ts`: 'ref.startEditing and ref.stopEditing…'; `EditingDataModes.test.ts`) |

### 2.3 Column meta (`GridColumnMeta`, on `columnDef.meta`)

| Member | Type | Description | Svelte | React file | Svelte target | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `align` | `Align` | Cell content alignment. Numbers default to right, text to left. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`DataGridBehaviour.test.ts`) |
| `headerAlign` | `Align` | Header label alignment. Independent from `align` and from parent groups. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`DataGridBehaviour.test.ts`) |
| `label` | `string` | Plain-text label used in menus, the sidebar and exports when `header` is a function. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`columns.test.ts`) |
| `pinnable` | `boolean` | Set to `false` to stop users pinning the column (header menu, sidebar, shortcut, or dragging it into a pinned area). | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`Menus.test.ts`, `columns.test.ts`) |
| `movable` | `boolean` | Set to `false` to stop users dragging the column to a new position. Others can still be dropped next to it; use `lockPosition` to prevent that too. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`PublicProps.test.ts`) |
| `resizable` | `boolean` | Set to `false` to stop users resizing or autosizing the column. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`Resizing.test.ts`: no separator, skipped by autosize and size-to-fit) |
| `sortable` | `boolean` | Set to `false` to stop users sorting by the column. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`DataGridBehaviour.test.ts` sorting block) |
| `filterable` | `boolean` | Set to `false` to hide the column's filter. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`columns.test.ts`) |
| `filterType` | `FilterType` | Which filter the column shows. Default: `'number'` or `'date'` from `dataType`, otherwise `'text'`. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`Filters.test.ts`) |
| `filterOptions` | `ReadonlyArray<string>` | Static options for the set filter. Client grids derive them from data when omitted. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`PublicProps.test.ts`) |
| `hideable` | `boolean` | Set to `false` to stop users hiding the column. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`Sidebar.test.ts`, `Menus.test.ts`) |
| `renamable` | `boolean` | With `columnRenaming`, whether users can rename the column. Default: `true` when `header` is a string. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`ColumnRename.test.ts`) |
| `lockPosition` | `boolean` | Keeps the column at its position: it cannot be dragged and others cannot be dropped past it. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`ColumnDrag.test.ts`) |
| `exportable` | `boolean` | Set to `false` to leave the column out of CSV/Excel exports and copied rows. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`Export.test.ts`; copied rows use the same filter) |
| `valueFormatter` | `BivariantFn<[value: unknown, row: unknown], string>` | Formats the value for display, copy and export. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`Export.test.ts` export; display and copy through `formatValue`/`getCopyValue`, copied unit tests) |
| `exportValue` | `BivariantFn<[value: unknown, row: unknown], ExportCellValue>` | Overrides the value written to CSV/Excel and copied. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`Export.test.ts`; `export.test.ts` unit) |
| `dataType` | `'text' \| 'number' \| 'date' \| 'boolean'` | Marks the value as numeric for default alignment, filters and Excel output. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`DataGridBehaviour.test.ts`, `CellEditing.test.ts`) |
| `editable` | `boolean \| BivariantFn<[row: unknown], boolean>` | Lets users edit this column's cells. A function decides per row (it gets the app's source row). Group rows, auto-created tree parents and server group rows are never editable. | same | `src/types.ts` | `src/types.ts` | ☑ done (`CellEditing.test.ts`, `EditingCore.test.ts`) |
| `editor` | `'text' \| 'number' \| 'select' \| 'date' \| 'checkbox' \| ComponentType<CellEditorProps>` | Built-in editor, or your own component. Default: from `dataType` (number → 'number', date → 'date', boolean → 'checkbox', otherwise 'text'). | `Component<CellEditorProps>` replaces `ComponentType` | `src/types.ts` | `src/types.ts` | ☑ done (`CellEditing.test.ts`: built-in editors and 'a custom editor gets CellEditorProps…'; `EditingUi.test.ts`) |
| `editorOptions` | `ReadonlyArray<{ label: string; value: unknown }>` | Choices for the 'select' editor (also passed to custom editors as `options`). | same | `src/types.ts` | `src/types.ts` | ☑ done (`CellEditing.test.ts`: 'the select editor commits the chosen option value') |
| `validate` | `BivariantFn<[value: unknown, row: unknown], string \| null \| undefined>` | Returns an error message to block an edit, or null/undefined to accept it. Runs on commit and for each pasted value. | same | `src/types.ts` | `src/types.ts` | ☑ done (`CellEditing.test.ts`: 'a validation error shows under the editor…'; `PasteClear.test.ts`) |
| `valueParser` | `BivariantFn<[text: string, row: unknown], unknown>` | Turns pasted or typed text into the column's value. Default: by editor type (numbers accept `1234.5` and the locale's format). | same | `src/types.ts` | `src/types.ts` | ☑ done (`editParse.test.ts`, `FillHandle.test.ts`) |
| `aggregation` | `AggregationKind \| BivariantFn<[values: unknown[]], unknown>` | How the column is summarized in group rows, tree parents and footer totals (`showFooterTotals`): a built-in kind, or a function that gets the values and returns the summary. | same | `src/types.ts` | `src/types.ts` | ☑ done (group rows and footer: `RowGrouping.test.ts`, `ServerGrouping.test.ts`; tree parents: `TreeData.test.ts`) |
| `headerBgColor` | `string` | Background of the column's header cell: any CSS colour, such as `'#eef2ff'`, `'var(--brand-50)'` or `light-dark(…)`. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`ColumnColors.test.ts`) |
| `cellBgColor` | `string \| BivariantFn<[value: unknown, row: unknown], string \| null \| undefined>` | Background of the column's cells: one CSS colour, or a function that gets the value and the app's source row and returns a colour (null or undefined for none). Applies to data rows, not group rows or footer totals. Row hover, selected rows and selected ranges still show over it. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`ColumnColors.test.ts`) |
| `fit` | `boolean` | Set to `false` to keep the column at its own width when columns are sized to fit the grid (`fitColumns`). | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`Resizing.test.ts`) |

### 2.4 Column renderers (`header`, `cell`, `footer`, `aggregatedCell`)

| React | Svelte | React file | Svelte target | Status |
| --- | --- | --- | --- | --- |
| Return a string or JSX | Return a string, `renderSnippet(snippet, params)` or `renderComponent(Component, props)` (from `@gridwise/svelte`, re-exported from `@tanstack/svelte-table`), rendered by `FlexRender` | `src/components/Body/Cell.tsx`, `Header/HeaderCell.tsx` | `Cell.svelte`, `HeaderCell.svelte` | ☑ done + tested (`PublicProps.test.ts` (snippet header, `renderComponent` cell), `DataGridBehaviour.test.ts` (snippet cell); `footer`/`aggregatedCell` are rendered by neither React nor Svelte) |
| A throwing renderer shows the error mark and calls `onRenderError` | `<svelte:boundary>` around each custom cell | `src/components/Body/CellErrorBoundary.tsx` | `CellErrorBoundary.svelte` | ☑ done + tested (`DataGridBehaviour` CellErrorBoundary block) |

### 2.5 `CellEditorProps` (custom editor contract)

| Member | Type | Description | Svelte | React file | Svelte target | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `value` | `unknown` | The current draft value. | Svelte component prop | `src/types.ts` | `src/types.ts` | ☑ done + tested (`CellEditing.test.ts`) |
| `row` | `unknown` | The app's source row object, without edits applied. | Svelte component prop | `src/types.ts` | `src/types.ts` | ☑ done + tested (`PublicProps.test.ts`) |
| `columnId` | `string` | Id of the column being edited. | Svelte component prop | `src/types.ts` | `src/types.ts` | ☑ done + tested (`PublicProps.test.ts`) |
| `onChange` | `(value: unknown) => void` | Updates the draft value. | Svelte component prop | `src/types.ts` | `src/types.ts` | ☑ done + tested (`CellEditing.test.ts`) |
| `onCommit` | `(move?: EditMove) => void` | Commits the current draft. `move` says where focus goes next, as Enter or Tab would. | Svelte component prop | `src/types.ts` | `src/types.ts` | ☑ done + tested (`CellEditing.test.ts`) |
| `onCancel` | `() => void` | Discards the draft and closes the editor. | Svelte component prop | `src/types.ts` | `src/types.ts` | ☑ done + tested (`PublicProps.test.ts`) |
| `error` | `string` | Validation or save error to show. | Svelte component prop | `src/types.ts` | `src/types.ts` | ☑ done + tested (`PublicProps.test.ts`) |
| `options` | `ReadonlyArray<{ label: string; value: unknown }>` | `meta.editorOptions`, for select-like editors. | Svelte component prop | `src/types.ts` | `src/types.ts` | ☑ done + tested (`PublicProps.test.ts`) |
| `ariaLabel` | `string` | Accessible name for the input, e.g. "Edit Price". Put it on the focusable element. | Svelte component prop | `src/types.ts` | `src/types.ts` | ☑ done + tested (`CellEditing.test.ts`) |
| `initialText` | `string` | Text that started the edit when the user typed a character; the editor should start with it. | Svelte component prop | `src/types.ts` | `src/types.ts` | ☑ done + tested (`PublicProps.test.ts`) |

### 2.6 `<DataGridThemeProvider>`

| Prop | Type | React file | Svelte target | Svelte form | Status |
| --- | --- | --- | --- | --- | --- |
| `theme` | `ThemeInput` | `src/theme/ThemeProvider.tsx` | `src/theme/ThemeProvider.svelte` | prop | ☑ done + tested (`ThemeProvider.test.ts`: applied, overrides with `base`, grid's prop wins, nearest provider wins, follows changes; `ssr/theming.test.ts`) |
| `colorMode` | `ColorMode` | same | same | prop | ☑ done + tested (`ThemeProvider.test.ts`, `ssr/theming.test.ts`) |
| `density` | `Density` | same | same | prop: the density a grid starts with | ☑ done + tested (`ThemeProvider.test.ts`, `ProviderDensity.test.ts`) |
| `children` | `ReactNode` | same | same | `children` snippet (required, as React's) | ☑ done + tested (`types/svelteProps.test.ts`) |

---

## 3. Headless API (`createDataGrid` / `useDataGrid`)

Svelte: `createDataGrid(options)` takes the options as a getter (or a plain object) and returns an object of live
getters with stable methods (spec §6). Destructuring a value member freezes it; methods are safe to destructure.

### 3.1 `DataGridInstance` (return value)

| Member | Type | Description | Svelte | React file | Svelte target | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `table` | `ReactTable<GridFeatures, TData>` | The underlying TanStack Table instance. | `SvelteTable` from `@tanstack/svelte-table` | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`ApiRenames.test.ts`) |
| `rows` | `GridRow<TData>[]` | The rows to render, in display order: data rows plus group rows when grouped. Collapsed rows are left out. With `pagination`, only the current page's rows. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done (`RowGrouping.test.ts`, `ServerGrouping.test.ts`, Phase 3 headless twins) |
| `pagination` | `GridPaginationApi \| null` | Pagination state and actions, or null without `pagination` (or with `fetchGroups` / `dataSource`). | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Pagination.test.ts`) |
| `config` | `GridConfig` | The current layout. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`HeadlessHistory.test.ts`) |
| `configApi` | `GridConfigApi` | Layout state and actions. Undo and redo are in `history`. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`HeadlessHistory.test.ts`, `headless.test.ts`) |
| `history` | `GridHistory` | Undo and redo for edits and layout changes, on one timeline. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`HeadlessHistory.test.ts`) |
| `columnTree` | `ColumnNode[]` | Column hierarchy in the current display order. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Sidebar.test.ts`) |
| `columnIndex` | `Map<string, ColumnNode>` | Every column and column group by id, as nodes of `columnTree`. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`tests/components/HeadlessMembers.test.ts` 'holds every column and column group by id, as nodes of the column tree') |
| `getColumnInfo` | `(id: string) => ColumnInfo \| undefined` | A column's definition details (label, meta, parent group), or undefined for an unknown id. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Sidebar.test.ts`) |
| `getLabel` | `(id: string) => string` | A column's plain-text label: the title the user gave it, else `meta.label`, else a string `header`, else the id. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Sidebar.test.ts`, `columns.test.ts`) |
| `data` | `DataState` | Loading state and actions for the rows. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`headless.test.ts`) |
| `selection` | `RowSelectionApi & {  count: number \| undefined;  selectedRows: () => TData[]` | Row selection state and actions. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`createDataGridReactivity.svelte.test.ts`, `selectionPerf.test.ts`) |
| `tree` | `(TreeState<TData> & { expandAll: () => void; collapseAll: () => void }) \| null` | Tree data state, or null when `treeData` isn't set. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done (`TreeData.test.ts`, `TreeDataUi.test.ts`, `EditingDataModes.test.ts`) |
| `allRowIds` | `string[]` | Every selectable data row id: all tree nodes, all filtered rows when grouped (collapsed ones too), else the rows. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done (`TreeData.test.ts` parent selection, `RowGrouping.test.ts` select all) |
| `isGroupRow` | `(row: GridRow<TData>) => boolean` | True for a group header row. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`ServerGrouping.test.ts`) |
| `serverGroups` | `Omit<ServerGroupsApi<TData>, 'tree'> \| null` | Server grouping state (`fetchGroups` + `fetchPage` while grouped), else null. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done (`RowGrouping.test.ts`, `ServerGrouping.test.ts`, Phase 3 headless twins) |
| `groupingEnabled` | `boolean` | Row grouping is available (off with `treeData` or `renderDetail`). | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done (`RowGrouping.test.ts`, `ServerGrouping.test.ts`, Phase 3 headless twins) |
| `grouped` | `boolean` | Rows are currently grouped. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`RowGrouping.test.ts`) |
| `actions` | `GridActions` | Layout actions: move, pin, align, hide, filter, sort, group and reset columns. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`ApiRenames.test.ts`, `createDataGridReactivity.svelte.test.ts`) |
| `views` | `ViewsApi` | Saved views: the list, the active one, and actions to apply, save, rename or delete them. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done (the `ref.views` and panel twins drive this object; `views.test.ts`) |
| `locale` | `GridLocale` | The UI text in use: English merged with the `locale` option. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`ServerGrouping.test.ts`, `CellEditing.test.ts`) |
| `options` | `UseDataGridOptions<TData>` | The options `useDataGrid` was called with. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Export.test.ts`) |
| `editing` | `GridEditingApi<TData>` | Cell editing state and actions. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`HeadlessHistory.test.ts`, `EditingCore.test.ts`) |

### 3.2 `GridActions` (`grid.actions`)

| Member | Type | Description | Svelte | React file | Svelte target | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `moveColumn` | `(activeId: string, overId: string) => boolean` | Moves a column (or column group) to where `overId` is. Returns `false` when the move isn't allowed (a locked or unmovable column, or a different parent group). | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`ApiRenames.test.ts`) |
| `canMoveColumn` | `(id: string) => boolean` | Whether the user may drag this column (`movable` isn't `false` and it isn't `lockPosition`). | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`ColumnDrag.test.ts`) |
| `pinColumn` | `(id: string, side: PinSide \| false) => void` | Pins a column (or group) to a side, or unpins it with `false`. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`ApiRenames.test.ts`) |
| `cyclePin` | `(id: string) => void` | Steps a column's pinning: unpinned → left → right → unpinned. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`tests/components/HeadlessMembers.test.ts` 'steps a column unpinned → left → right → unpinned', 'pins a column group as a whole'; the hotkey: `Hotkeys.test.ts`) |
| `getPinSide` | `(id: string) => PinSide \| false` | The side a column is pinned to, or `false`. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`createDataGridReactivity.svelte.test.ts`) |
| `setAlign` | `(id: string, target: 'cell' \| 'header', align: Align) => void` | Sets a column's cell or header alignment. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`createDataGridReactivity.svelte.test.ts`, `DataGridBehaviour.test.ts`) |
| `renameColumn` | `(id: string, label: string \| undefined) => void` | Gives a column another title; `undefined` or an empty one restores the original. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`ColumnRename.test.ts`) |
| `getAlign` | `(id: string) => Required<AlignmentConfig>` | A column's current cell and header alignment, including defaults. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`createDataGridReactivity.svelte.test.ts`) |
| `setVisibility` | `(ids: string[], visible: boolean) => void` | Shows or hides columns. Groups apply to their leaf columns; columns with `hideable: false` aren't hidden. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Sidebar.test.ts`) |
| `setColumnFilter` | `(id: string, value: ColumnFilterValue \| undefined) => void` | Sets a column's filter; `undefined` clears it. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Filters.test.ts` filter editors, `NumberDateFilters.test.ts`) |
| `clearFilters` | `() => void` | Clears every column filter and the quick search. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Filters.test.ts`) |
| `setGlobalFilter` | `(value: string) => void` | Sets the quick search text. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`TreeDataUi.test.ts`, `Filters.test.ts`) |
| `setSorting` | `(sorting: SortingState) => void` | Replaces the sorting. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Pagination.test.ts` 'a sort change goes back to the first page' calls it and checks the sorted rows) |
| `toggleSidebar` | `(open?: boolean) => void` | Opens or closes the sidebar; toggles it when `open` is omitted. Not recorded for undo. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`SidebarTabs.test.ts` panels open and close through it) |
| `setDensity` | `(density: Density) => void` | Sets the row density. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Toolbar.test.ts`) |
| `setGrouping` | `(grouping: string[]) => void` | Sets the grouped column ids, outermost first; `[]` ungroups. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done (`RowGrouping.test.ts`, `ServerGrouping.test.ts`, Phase 3 headless twins) |
| `setColumnSizes` | `(sizes: Record<string, number>) => void` | Sets the width of the given columns, in pixels. Other columns keep theirs. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Resizing.test.ts`, `FitColumns.test.ts`) |
| `resetColumn` | `(id: string) => void` | Resets a column's (or group's) title, width, visibility, alignment and pinning to the defaults. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`tests/components/HeadlessMembers.test.ts` "resets a column's width, visibility, alignment and pinning…", 'resets a group and every column in it') |
| `resetColumns` | `() => void` | Resets the whole layout, like `ref.resetConfig()`. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Sidebar.test.ts`) |

### 3.3 `DataState` (`grid.data`)

| Member | Type | Description | Svelte | React file | Svelte target | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `status` | `InfiniteStatus` | `'loading'` for the first page, `'loadingMore'` for later ones, `'error'` after a failure. Client data is always `'success'`. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`headless.test.ts`, `ServerGrouping.test.ts`) |
| `error` | `unknown` | The last loading error, or a falsy value. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`tests/components/HeadlessMembers.test.ts` 'is the last loading error of fetchPage…', "is a dataSource's error", 'is falsy for client data') |
| `hasNextPage` | `boolean` | Whether more rows can be loaded. Always `false` for client data. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`PaginationUi.test.ts`, `Pagination.test.ts`) |
| `isFetching` | `boolean` | A request is in flight. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Pagination.test.ts`) |
| `totalCount` | `number \| undefined` | Total rows if known: the data length on the client, the server's `totalCount` otherwise. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Selection.test.ts`) |
| `isServer` | `boolean` | The rows come from `fetchPage` or `dataSource`. | live getter | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Export.test.ts`) |
| `fetchNextPage` | `() => void` | Loads the next page. Does nothing for client data. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`ApiRenames.test.ts`, `PublicProps.test.ts`) |
| `retry` | `() => void` | Loads again after an error. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`ServerGrouping.test.ts`, `PublicProps.test.ts`) |
| `refresh` | `() => void` | Reloads the server rows from the first page. Does nothing for client data. | same | `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`EditingDataModes.test.ts`) |

### 3.4 `GridEditingApi` (`grid.editing`)

| Member | Type | Description | Svelte | React file | Svelte target | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `mode` | `'cell' \| 'row'` | The `editMode` in use. | same | `src/types.ts` | `src/features/editing/useCellEditing.svelte.ts` | ☑ done (the group 8 component twins: `CellEditing`, `RowEditing`, `PasteClear`, `EditUndo`; `EditingCore.test.ts`) |
| `active` | `{ rowId: string; columnId: string } \| null` | The cell whose editor has focus, or null. | same | `src/types.ts` | `src/features/editing/useCellEditing.svelte.ts` | ☑ done (the group 8 component twins: `CellEditing`, `RowEditing`, `PasteClear`, `EditUndo`; `EditingCore.test.ts`) |
| `activeRowId` | `string \| null` | Row mode: the row being edited, or null. | same | `src/types.ts` | `src/features/editing/useCellEditing.svelte.ts` | ☑ done (the group 8 component twins: `CellEditing`, `RowEditing`, `PasteClear`, `EditUndo`; `EditingCore.test.ts`) |
| `isEditable` | `(row: GridRow<TData>, columnId: string) => boolean` | Whether the user may edit this cell (`meta.editable`; never group or filler rows). | same | `src/types.ts` | `src/features/editing/useCellEditing.svelte.ts` | ☑ done (the group 8 component twins: `CellEditing`, `RowEditing`, `PasteClear`, `EditUndo`; `EditingCore.test.ts`) |
| `start` | `(rowId: string, columnId: string, initialText?: string) => void` | Opens the editor on a cell (or its row in row mode). `initialText` starts the draft with typed text. | same | `src/types.ts` | `src/features/editing/useCellEditing.svelte.ts` | ☑ done (the group 8 component twins: `CellEditing`, `RowEditing`, `PasteClear`, `EditUndo`; `EditingCore.test.ts`) |
| `stop` | `(options?: { cancel?: boolean }) => void` | Closes the editor: commits by default, or discards with `{ cancel: true }`. | same | `src/types.ts` | `src/features/editing/useCellEditing.svelte.ts` | ☑ done (the group 8 component twins: `CellEditing`, `RowEditing`, `PasteClear`, `EditUndo`; `EditingCore.test.ts`) |
| `commit` | `(move?: EditMove) => void` | Commits the draft, then moves focus as Enter or Tab would (`move`). | same | `src/types.ts` | `src/features/editing/useCellEditing.svelte.ts` | ☑ done (the group 8 component twins: `CellEditing`, `RowEditing`, `PasteClear`, `EditUndo`; `EditingCore.test.ts`) |
| `getDraft` | `(rowId: string, columnId: string) => unknown` | The draft value of a cell being edited. | same | `src/types.ts` | `src/features/editing/useCellEditing.svelte.ts` | ☑ done (the group 8 component twins: `CellEditing`, `RowEditing`, `PasteClear`, `EditUndo`; `EditingCore.test.ts`) |
| `setDraft` | `(rowId: string, columnId: string, value: unknown) => void` | Updates the draft value of a cell being edited. | same | `src/types.ts` | `src/features/editing/useCellEditing.svelte.ts` | ☑ done (the group 8 component twins: `CellEditing`, `RowEditing`, `PasteClear`, `EditUndo`; `EditingCore.test.ts`) |
| `getError` | `(rowId: string, columnId: string) => string \| undefined` | Validation or save error for a cell, if any. | same | `src/types.ts` | `src/features/editing/useCellEditing.svelte.ts` | ☑ done (the group 8 component twins: `CellEditing`, `RowEditing`, `PasteClear`, `EditUndo`; `EditingCore.test.ts`) |
| `getStatus` | `(rowId: string, columnId: string) => 'saving' \| 'saved' \| undefined` | Save state of a cell while `onCellEdit` runs (`'saving'`) and just after it succeeds (`'saved'`). | same | `src/types.ts` | `src/features/editing/useCellEditing.svelte.ts` | ☑ done (the group 8 component twins: `CellEditing`, `RowEditing`, `PasteClear`, `EditUndo`; `EditingCore.test.ts`) |
| `paste` | `(text: string) => void` | Pastes TSV text at the range or focused cell, as the paste event does. | same | `src/types.ts` | `src/features/editing/useCellEditing.svelte.ts` | ☑ done (the group 8 component twins: `CellEditing`, `RowEditing`, `PasteClear`, `EditUndo`; `EditingCore.test.ts`) |
| `clear` | `() => void` | Clears the range or focused cell, as Delete does. | same | `src/types.ts` | `src/features/editing/useCellEditing.svelte.ts` | ☑ done (the group 8 component twins: `CellEditing`, `RowEditing`, `PasteClear`, `EditUndo`; `EditingCore.test.ts`) |

### 3.5 `PaginationState` / `GridPaginationApi` (`grid.pagination`)

| Member | Type | Description | Svelte | React file | Svelte target | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `pageIndex` | `number` | Zero-based page number. | same | `src/types.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Pagination.test.ts`) |
| `pageSize` | `number` | Rows per page. | same | `src/types.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Pagination.test.ts`) |
| `pageCount` | `number \| undefined` | Number of pages, when known (client data, or `fetchPage` returned `totalCount`). | same | `src/types.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Pagination.test.ts`) |
| `rowCount` | `number \| undefined` | Rows across all pages, when known. | same | `src/types.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Pagination.test.ts`) |
| `canPreviousPage` | `boolean` | Whether there is a page before this one. | same | `src/types.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Pagination.test.ts`) |
| `canNextPage` | `boolean` | Whether there is a page after this one. | same | `src/types.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Pagination.test.ts`) |
| `setPagination` | `(next: Partial<PaginationState>) => void` | Goes to a page and/or changes the page size. | same | `src/types.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (`Pagination.test.ts`) |

### 3.6 `GridHistory` (`grid.history`)

| Member | Type | Description | Svelte | React file | Svelte target | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `undo` | `() => void` | Undoes the latest step, an edit or a layout change. | same | `src/types.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (HeadlessHistory) |
| `redo` | `() => void` | Redoes the latest undone step. | same | `src/types.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (HeadlessHistory) |
| `canUndo` | `boolean` | Whether there is a step to undo. | same | `src/types.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (HeadlessHistory) |
| `canRedo` | `boolean` | Whether there is a step to redo. | same | `src/types.ts` | `src/core/useDataGrid.svelte.ts` | ☑ done + tested (HeadlessHistory) |

### 3.7 Option objects

**`HotkeysOptions`**

| Member | Type | Description | Svelte | React file | Svelte target | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `enabled` | `boolean` | Set to `false` to turn off the grid's keyboard handling: shortcuts and arrow-key navigation. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`Hotkeys.test.ts`: every action but `paste`, and the navigation keys; `ShortcutsDialog.test.ts`; paste: `PasteClear.test.ts`) |
| `bindings` | `Partial<Record<GridHotkeyAction, string \| null>>` | Override or disable (`null`) individual shortcuts by action id. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`Hotkeys.test.ts`: an override and `null` for every action but `paste`; `ShortcutsDialog.test.ts`; `paste` takes only `null` (the browser's paste event): `PasteClear.test.ts`) |

**`SidebarOptions`**

| Member | Type | Description | Svelte | React file | Svelte target | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `enabled` | `boolean` | Whether the sidebar (its button strip and its toolbar toggle) is available. It starts closed unless `initialConfig.sidebarOpen` is true. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`SidebarTabs.test.ts`, `ExternalControls.test.ts`, `Sidebar.test.ts`) |
| `position` | `'left' \| 'right'` | Which side of the grid the sidebar opens on. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`SidebarTabs.test.ts`, `ExternalControls.test.ts`, `Sidebar.test.ts`) |
| `buttons` | `boolean` | Shows the strip of panel buttons on the grid's edge. Set to `false` to open the panels only from your own controls, with `ref.openSidebar()` and `ref.closeSidebar()`. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`SidebarTabs.test.ts`, `ExternalControls.test.ts`, `Sidebar.test.ts`) |
| `columns` | `boolean` | Shows the Columns tab. Default: on, unless `tabs` is given and leaves it out. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`SidebarTabs.test.ts`, `ExternalControls.test.ts`, `Sidebar.test.ts`) |
| `filters` | `boolean` | Shows the Filters tab. Default: off, unless `tabs` lists it. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`SidebarTabs.test.ts`, `ExternalControls.test.ts`, `Sidebar.test.ts`) |
| `views` | `boolean` | Shows the Views tab (saved views). Default: off, unless `tabs` lists it. | same | `src/types.ts` | `src/types.ts` | ☑ done (`SidebarTabs.test.ts`; panel content: `ViewsPanel.test.ts`) |
| `tabs` | `SidebarTab[]` | The order of the tabs. A tab listed here is on unless its flag is `false`; tabs turned on by a flag but not listed come after. Each tab gets a button in the sidebar's strip; with none, there is no sidebar. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`SidebarTabs.test.ts`, `ExternalControls.test.ts`, `Sidebar.test.ts`) |
| `defaultTab` | `SidebarTab` | The tab shown first. Default: the first tab shown. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`SidebarTabs.test.ts`, `ExternalControls.test.ts`, `Sidebar.test.ts`) |

**`ToolbarControls`**

| Member | Type | Description | Svelte | React file | Svelte target | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `search` | `boolean` | The quick search box. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`ToolbarControls.test.ts`) |
| `undoRedo` | `boolean` | The undo and redo buttons. Their shortcuts work either way. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`Toolbar.test.ts`) |
| `density` | `boolean` | The density picker (compact, standard, comfortable). | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`Toolbar.test.ts`, `ToolbarControls.test.ts`) |
| `export` | `boolean` | The export button and menu. Its shortcut works either way. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`Export.test.ts` toolbar button; `ToolbarControls.test.ts` 'shows each control…' and the hidden button's Mod+E) |
| `shortcuts` | `boolean` | The keyboard shortcuts button. Its shortcut works either way. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`ToolbarControls.test.ts`, `ShortcutsDialog.test.ts`: opens the dialog, focus back to it on close, works with `hotkeys.enabled: false`) |
| `sidebarToggle` | `boolean` | @deprecated Does nothing since 4.6: the sidebar has its own button strip, one button per panel. Open it from your own controls with `ref.openSidebar()`. Ctrl/⌘+B still toggles it. Removed in the next major version. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`Sidebar.test.ts` warns once) |

**`TreeDataCommonOptions`** (plus one of `getDataPath` / `getChildren` / `getParentId`, and `getLabel`)

| Member | Type | Description | Svelte | React file | Svelte target | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `column` | `{  header?: string;  size?: number;  minSize?: number;  showChildCount?: boolean;  renderLabel?: (row: GridRow<TData>, label: string) => ReactNode` | The automatic tree column (id `dg-tree`). | `renderLabel` is a `Snippet<[row, label]>` | `src/types.ts` | `src/types.ts` | ☑ done (`TreeDataUi.test.ts`: `renderLabel` snippet, `showChildCount`, `header`, `size` and its 260px default; `minSize` only reaches TanStack's resize clamp, untested here as in React) |
| `defaultExpanded` | `number` | How many levels start expanded: 0 = none (default), 1 = top level, -1 = all. | same | `src/types.ts` | `src/types.ts` | ☑ done + tested (`treeData.test.ts`, `TreeDataUi.test.ts`) |
| `isOpenByDefault` | `(row: TData, depth: number) => boolean` | Decide per row whether it starts expanded. Overrides `defaultExpanded`. | same | `src/types.ts` | `src/types.ts` | ☑ done (`TreeDataUi.test.ts`) |
| `excludeChildrenWhenFiltering` | `boolean` | By default, when a parent matches a filter all of its children are shown. Set this to show only the children that match too (ancestors of matches are always kept). | same | `src/types.ts` | `src/types.ts` | ☑ done (`TreeDataUi.test.ts`, both settings) |
| `selectDescendants` | `boolean` | Selecting a parent selects all its descendants. Default true. | same | `src/types.ts` | `src/types.ts` | ☑ done (`TreeData.test.ts` default, `TreeDataUi.test.ts` `false`) |

### 3.8 Context providers → `setContext` / `getContext`

| React context | Provides | React file | Svelte target | Status |
| --- | --- | --- | --- | --- |
| `ThemeContext` | `{ theme?, colorMode?, density? }` | `src/theme/ThemeProvider.tsx` | `ThemeProvider.svelte` sets it through `setThemeContext`; internal `useThemeContext()` (`theme/ThemeProvider.ts`) reads it; getters keep it reactive (D6, D47) | ☑ done + tested (`ThemeProvider.test.ts` "follows the provider's props when they change" fails with a plain object) |
| `LocaleContext` | merged `GridLocale` | `src/features/i18n/LocaleProvider.tsx` | no separate context: components read `useGridUi().grid.locale` (`$derived(mergeLocale(locale))`); `LocaleProvider.ts` keeps `mergeLocale` (D22, D48) | ☑ done + tested (`I18n.test.ts` 'a new locale re-renders…' and 'a partial locale…'; `locale.test.ts` twin) |
| `GridUiContext` | grid, UI props, virtualizers, refs, focus/range/editing/drag state | `src/components/GridContext.tsx` | `GridContext.ts` (`setGridUi(ctx)` / `useGridUi()`, throws outside a grid; members are getters) | ☑ done + tested (`GridContext.test.ts` 'useGridUi throws outside a grid', "each grid's parts read their own grid's context"; every component test renders through it) |

---

## 4. Locale keys (`GridLocale`, 164 keys; `en.ts` copied byte-identical)

Every key is kept with the same name and signature. Each group's row is ticked when every string in it is rendered
from the locale in a test (or pinned by `locale.test`).

| Group | Keys | React file | Svelte target | Status |
| --- | --- | --- | --- | --- |
| Identity and status (11) | `code` `grid` `loading` `loadingMore` `noRows` `noRowsFiltered` `error` `retry` `endOfData` `rowsCount` `renderError` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (all 11 in `I18n.test.ts`; `code` formats numbers there and in `ssr/i18n.test.ts`) |
| Quick search (3) | `search` `searchPlaceholder` `clearSearch` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (`I18n.test.ts`) |
| Export (9) | `export` `exportCsv` `exportExcel` `exportScope` `exportScopeSelected` `exportScopeLoaded` `exportScopeAll` `exportProgress` `cancel` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (byte-identical locale; `Export.test.ts` renders all nine) |
| Toolbar and density (8) | `density` `densityCompact` `densityStandard` `densityComfortable` `toggleSidebar` `shortcuts` `undo` `redo` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (7 in `I18n.test.ts`; `toggleSidebar` is rendered nowhere in React since the toolbar toggle was deprecated, D48) |
| Sorting (3) | `sortAscending` `sortDescending` `clearSort` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (`I18n.test.ts`, header menu of a sorted column) |
| Filter UI (4) | `filter` `clearFilter` `clearAllFilters` `activeFilters` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (`Filters.test.ts`, `ApiRenames.test.ts`) |
| Column menu, pinning, alignment, sizing (19) | `pinLeft` `pinRight` `unpin` `alignLeft` `alignCenter` `alignRight` `cellAlignment` `headerAlignment` `autosizeColumn` `autosizeAll` `sizeColumnsToFit` `hideColumn` `resetColumn` `resetColumns` `columnMenu` `resizeColumn` `dragColumn` `groupBy` `ungroup` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (all 19 in `I18n.test.ts`; `groupBy`/`ungroup` also in `RowGrouping.test.ts`) |
| Filter operators and editors (26) | `filterContains` `filterNotContains` `filterEquals` `filterStartsWith` `filterEndsWith` `filterBlank` `filterNotBlank` `filterNotEquals` `filterLessThan` `filterLessThanOrEqual` `filterGreaterThan` `filterGreaterThanOrEqual` `filterBetween` `filterOn` `filterBefore` `filterAfter` `filterToday` `filterLast7Days` `filterThisMonth` `filterValue` `filterValueTo` `filterOperator` `filterSearchValues` `filterSelectAll` `apply` `reset` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (the 24 React renders in `I18n.test.ts`; `apply` and `reset` are rendered nowhere in React, D48; `filterLast7Days` was missing from this row, and from the old 163-key count) |
| Row selection (6) | `selectRow` `selectAllRows` `selectAllAcrossPages` `allRowsSelected` `rowsSelected` `clearSelection` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (strings asserted in `Selection.test.ts`) |
| Sidebar (8) | `columns` `filters` `views` `searchColumns` `noFilterableColumns` `showColumn` `pin` `alignment` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (byte-identical locale; `SidebarTabs.test.ts`, `Sidebar.test.ts`; `alignment` is a config key React never renders) |
| Saved views (13) | `viewName` `saveView` `saveAsNewView` `renameView` `duplicateView` `deleteView` `setDefaultView` `defaultView` `viewModified` `noView` `builtIn` `copySuffix` `newViewName` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (all 13 in `I18n.test.ts`) |
| Shortcuts dialog (3) | `shortcutsTitle` `close` `shortcutLabels` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (byte-identical; title, close button and labels in `ShortcutsDialog.test.ts`, `CellEditing.test.ts`, `ExternalControls.test.ts`) |
| Editing, paste, fill (9) | `edit` `invalidValue` `editCell` `editSaving` `editSaveFailed` `editInvalid` `pasteSkipped` `cellsCleared` `cellsFilled` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (`CellEditing.test.ts`, `EditingCore.test.ts`, `PasteClear.test.ts`, `FillHandle.test.ts` (`edit` is unused in React too)) |
| Row drag (5) | `rowDragHandle` `rowDragStart` `rowDragOver` `rowDrop` `rowDragCancel` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (byte-identical locale; all 5 announced or rendered in `RowDrag.test.ts`) |
| Master-detail and tree (7) | `expandRow` `detailColumn` `detailPanel` `collapseRow` `treeColumn` `expandAll` `collapseAll` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done (`TreeData.test.ts`, `RowGrouping.test.ts`, `MasterDetail.test.ts`: `detailColumn` header, `detailPanel` region name) |
| Grouping (5) | `groupPanelPlaceholder` `total` `groupRowCount` `groupBlank` `groupLoadError` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done (`RowGrouping.test.ts`, `ServerGrouping.test.ts`: placeholder, total, count, (Blank), load error) |
| Cell menu (3) | `copy` `copyWithHeaders` `filterByValue` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (`CellMenu.test.ts`) |
| Pagination (8) | `pagination` `rowsPerPage` `firstPage` `previousPage` `nextPage` `lastPage` `pageStatus` `pageRange` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (byte-identical locale; all 8 rendered in `Pagination.test.ts`) |
| Server data (1) | `serverCursorStuck` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (`InfiniteCursor.test.ts`, `ServerGrouping.test.ts`) |
| Row groups section and group chips (13) | `rowGroups` `rowGroupsEmpty` `moveGroupUp` `moveGroupDown` `groupByColumn` `groupChipRoleDescription` `groupChipInstructions` `groupChipPickedUp` `groupChipMoved` `groupChipOutside` `groupChipDropped` `groupChipRemoved` `groupChipCancelled` | `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` (byte-identical) | ☑ done + tested (10 in `I18n.test.ts`: the section, chip role description, instructions (also after a locale change) and the PickedUp/Moved/Cancelled announcements; PickedUp, Moved, Dropped, Outside and Removed announced in a real browser, in English: `e2e/grouping.spec.ts` 'group chip announcements'. Found PickedUp never written: dnd-kit/dom's same-tick dragover onto the chip itself replaced it, so that one isn't announced (D49); the live region is React's, in the grid portal, with no debounce (D14, `DndAccessibility.test.ts`)) |

---

## 5. Styling

### 5.1 CSS variables (29, written by `themeToCssVars` in `src/theme/tokens.ts`, copied byte-identical)

| Variable | Kind | React file | Svelte target | Status |
| --- | --- | --- | --- | --- |
| `--dg-bg` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`misc.test.ts`, `Theming.test.ts`) |
| `--dg-header-bg` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-header-text` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-border` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-row-hover` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-row-selected` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-row-stripe` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-range-bg` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-range-border` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-text` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-text-muted` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-accent` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`misc.test.ts`, `PublicProps.test.ts`, `Theming.test.ts`) |
| `--dg-accent-text` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-danger` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-focus-ring` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-menu-bg` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-menu-shadow` | shadow | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-input-bg` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-input-border` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-overlay-bg` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-skeleton` | colour | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-pinned-shadow` | shadow | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-radius` | length | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-font` | font family | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-font-size` | length | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-header-font-weight` | number | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`Theming.test.ts`: on the root for every preset in both modes; `ssr/theming.test.ts`) |
| `--dg-row-height` | density | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`misc.test.ts`, `Theming.test.ts`) |
| `--dg-header-height` | density | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`misc.test.ts`, `Theming.test.ts`) |
| `--dg-cell-px` | density | `src/theme/tokens.ts` | `src/theme/tokens.ts` | ☑ done + tested (`misc.test.ts`, `Theming.test.ts`) |

### 5.2 `classNames` slots (`ClassNameSlot`, 16)

| Slot | Applied to | React file | Svelte target | Status |
| --- | --- | --- | --- | --- |
| `root` | the grid root | `src/DataGrid.tsx` | `src/DataGrid.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `toolbar` | the toolbar | `src/components/Toolbar/Toolbar.tsx` | `src/components/Toolbar/Toolbar.svelte` | ☑ done + tested (`Toolbar.test.ts` class slot) |
| `header` | the header block | `src/components/Header/Header.tsx` | `src/components/Header/Header.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `headerCell` | each header cell | `src/components/Header/HeaderCell.tsx` | `src/components/Header/HeaderCell.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `filterCell` | each floating filter cell | `src/components/Header/FilterRow.tsx` | `src/components/Header/FilterRow.svelte` | ☑ done + tested (`ClassNames.test.ts`) |
| `body` | the body | `src/components/Body/VirtualBody.tsx` | `src/components/Body/VirtualBody.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `row` | each data row | `src/components/Body/Row.tsx` | `src/components/Body/Row.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `cell` | each data cell | `src/components/Body/Cell.tsx` | `src/components/Body/Cell.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `sidebar` | the sidebar | `src/components/Sidebar/ColumnsSidebar.tsx` | `src/components/Sidebar/ColumnsSidebar.svelte` | ☑ done + tested (`Sidebar.test.ts` classNames.sidebar) |
| `menu` | menus | `src/components/Menu/Menu.tsx` | `src/components/Menu/Menu.svelte` | ☑ done + tested (`ClassNames.test.ts` classNames.menu) |
| `overlay` | loading/empty/error overlays | `src/components/Overlay/Overlays.tsx` | `src/components/Overlay/Center.svelte` | ☑ done + tested (`PublicProps.test.ts`) |
| `editor` | the built-in editor input | `src/features/editing/CellEditor.tsx` | `src/features/editing/CellEditor.svelte` | ☑ done (`EditingUi.test.ts` 'classNames.editor goes on the built-in editor…') |
| `pager` | the pager bar | `src/features/pagination/Pager.tsx` | `src/features/pagination/Pager.svelte` | ☑ done + tested (`Pagination.test.ts`) |
| `pinnedRow` | each pinned row | `src/features/pinnedRows/PinnedRows.tsx` | `src/features/pinnedRows/PinnedRows.svelte` | ☑ done + tested (`PinnedRows.test.ts`) |
| `rowDragHandle` | each row grip | `src/features/rowDrag/DragColumn.tsx` | `src/features/rowDrag/DragHandle.svelte` | ☑ done + tested (`RowDrag.test.ts`) |
| `fillHandle` | the fill handle | `src/features/fill/useFillHandle.ts` | `src/features/fill/useFillHandle.svelte.ts` | ☑ done (`EditingUi.test.ts` '…classNames.fillHandle on the handle') |

### 5.3 Stylesheet, component classes and data attributes

| Item | React | Svelte target | Status |
| --- | --- | --- | --- |
| Stylesheet | `src/styles.css`: Tailwind v4, no preflight, `@layer theme, base, components, utilities`, `@custom-variant dark` on `[data-dg-mode="dark"]` | `src/styles.css` (drift `patch`: `@source` globs) | ☑ done + tested (`stylesheet.test.ts`: layers, no preflight, `dark:` compiles to `[data-dg-mode="dark"]`, colour mapping; `buildOutput.test.ts`) |
| Utility class strings | inline in markup (`bg-dg-header`, `text-dg-muted`, …) | identical strings in `.svelte` markup | ☑ done + tested (`markupParity.test.ts` 'every component file uses React\'s class tokens and data attributes' against React's recording per source file (`scripts/react-markup.json`, kept true by `pnpm check:drift`); each React file's set of tokens is compared with its Svelte port's (same path and name, or the Svelte files `PORTED_FROM` lists when one React file became several components), so a token new to a component, or dropped from one while a sibling in its folder still uses it, fails ('a token dropped from one component fails even while a sibling in its folder still uses it'); a token moved between elements of one component, reordered, or swapped for one the component already uses is not caught; the group chips' drop-target ring is the one recorded class difference, D51, besides icon names that aren't classes, D25) |
| Component classes | `.dg-root .dg-cell .dg-cell-content .dg-row .dg-pinned-start .dg-pinned-end .dg-sr .dg-skeleton .dg-editor .dg-editor-wrap .dg-edit-msg .dg-group-chip` and the rest used in markup | same | ☑ done + tested (`markupParity.test.ts` 'every component file uses React\'s class tokens and data attributes' against React's recording per source file (`scripts/react-markup.json`, kept true by `pnpm check:drift`); each React file's set of tokens is compared with its Svelte port's (same path and name, or the Svelte files `PORTED_FROM` lists when one React file became several components), so a token new to a component, or dropped from one while a sibling in its folder still uses it, fails ('a token dropped from one component fails even while a sibling in its folder still uses it'); a token moved between elements of one component, reordered, or swapped for one the component already uses is not caught) |
| Root data attributes | `data-dg-mode`, `data-dg-theme`, `data-dg-density` | same | ☑ done + tested (`Theming.test.ts`, `ThemeProvider.test.ts`, `ssr/theming.test.ts`) |
| Feature data attributes | `data-dg-detail`, `data-dg-drag-handle`, `data-dg-drag-preview`, `data-dg-fill-handle`, `data-dg-sticky`, `data-dg-group-panel`, `data-dg-group-chip`, `data-dg-group-chip-preview`, `data-dg-size`, `data-dg-sidebar`, `data-dg-sidebar-strip`, `data-dg-sidebar-title` | same | ☑ done + tested (`markupParity.test.ts` 'every component file uses React\'s class tokens and data attributes' against React's recording per source file (`scripts/react-markup.json`, kept true by `pnpm check:drift`); each React file's set of tokens is compared with its Svelte port's (same path and name, or the Svelte files `PORTED_FROM` lists when one React file became several components), so a token new to a component, or dropped from one while a sibling in its folder still uses it, fails ('a token dropped from one component fails even while a sibling in its folder still uses it'); a token moved between elements of one component, reordered, or swapped for one the component already uses is not caught) |
| Cell/row state attributes | `data-row-id`, `data-col-id`, `data-index`, `data-focused`, `data-range`, `data-edge-top/bottom/start/end`, `data-fill`, `data-editing`, `data-edit-status`, `data-edit-error`, `data-dragging`, `data-drop`, `data-pinned`, `data-resizing`, `data-header-group`, `data-bg` | same | ☑ done + tested (`markupParity.test.ts` 'every component file uses React\'s class tokens and data attributes' against React's recording per source file (`scripts/react-markup.json`, kept true by `pnpm check:drift`); each React file's set of tokens is compared with its Svelte port's (same path and name, or the Svelte files `PORTED_FROM` lists when one React file became several components), so a token new to a component, or dropped from one while a sibling in its folder still uses it, fails ('a token dropped from one component fails even while a sibling in its folder still uses it'); a token moved between elements of one component, reordered, or swapped for one the component already uses is not caught) |
| Numeric inline styles get `px` | React adds `px` | write `` `${n}px` `` everywhere (Svelte doesn't) | ☑ done + tested (`DataGrid.test.ts`, `RowGrouping.test.ts`) |
| No `class`/`style` passthrough on `<DataGrid>` | React has none (`classNames.root`) | same as React (Q6) | ☑ done + tested (`types/svelteProps.test.ts` 'DataGrid props have no class or style passthrough (Q6)'; `DataGrid.test.ts` 'class and style given to the grid never reach its root; classNames.root does') |

---

## 6. Hotkeys

### 6.1 Configurable shortcuts (`defaultHotkeys`, `GridHotkeyAction`)

Registered with `@tanstack/svelte-hotkeys` 1.1 `createHotkeysAttachment` on the grid root or body element (React
passes `target` refs to `useHotkeys`), `ignoreInputs: true`, `preventDefault: false`, `conflictBehavior: 'allow'`,
with the target filter in `run` (detail panels, drag grip). Each row needs a component test and the help dialog label.

| Action | Default | Target | React file | Svelte target | Status |
| --- | --- | --- | --- | --- | --- |
| `copy` | `Mod+C` | body (grid element) | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`) |
| `paste` | `Mod+V` | body (grid element) — browser paste event; binding can only be `null` | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`PasteClear.test.ts`: the paste event, `bindings.paste: null`, `enabled: false`) |
| `selectAll` | `Mod+A` | body (grid element) | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`) |
| `toggleRowSelection` | `Space` | body (grid element) | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`CellEditing.test.ts`: 'Space and click toggle a checkbox cell; Space elsewhere still toggles row selection'; `Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`) |
| `focusSearch` | `Mod+F` | grid root | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`) |
| `openFilter` | `Alt+ArrowDown` | grid root | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`) |
| `alignLeft` | `Mod+Shift+L` | grid root | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`) |
| `alignCenter` | `Mod+Shift+C` | grid root | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`) |
| `alignRight` | `Mod+Shift+R` | grid root | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`) |
| `cyclePin` | `Mod+Shift+P` | grid root | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`) |
| `toggleSidebar` | `Mod+B` | grid root | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`) |
| `undo` | `Mod+Z` | grid root | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`EditUndo.test.ts`: Mod+Z; `Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`) |
| `redo` | `Mod+Shift+Z` | grid root | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`) |
| `export` | `Mod+E` | grid root | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`) |
| `help` | `Shift+/` | grid root — typed as a cast (`Shift+/` is outside 1.1's typed union too: `{ key: '/', shift: true }` compiles, the string doesn't; it matches `?` with Shift) | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`ShortcutsDialog.test.ts`: default, rebound, `null`, `enabled: false`, its dialog label; `CellEditing.test.ts`) |
| `toggleExpand` | `Alt+Enter` | grid root | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`, on group rows; tree rows open and close, leaves ignore it: `Hotkeys.test.ts`; detail panels: `MasterDetail.test.ts`) |
| `clearCells` | `Delete` | body (grid element) — only with editable columns | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`PasteClear.test.ts`: Delete; `Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`) |
| `fillDown` | `Mod+D` | body (grid element) — only with `fillHandle` and editable columns | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`FillHandle.test.ts`: Mod+D; `Hotkeys.test.ts`: default key, `bindings` override, `null`, `enabled: false`) |

### 6.2 Fixed navigation keys (not configurable)

| Key | Action | React file | Svelte target | Status |
| --- | --- | --- | --- | --- |
| `ArrowUp` | move focus up | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`PublicProps.test.ts`) |
| `ArrowDown` | move focus down | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done (`CellMenu.test.ts` 'Shift+F10 on the focused cell…', `PasteClear.test.ts`) |
| `ArrowLeft` | move focus left (mirrored in RTL; collapses tree/group rows) | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (plain moves: `PublicProps.test.ts`; collapses tree rows: `TreeData.test.ts`; collapses group rows and focuses the parent group: `RowGrouping.test.ts`; RTL: moves to the next column, tree/group keys not mirrored, as React: `Rtl.test.ts`; real focus: `e2e/grid.spec.ts`) |
| `ArrowRight` | move focus right (mirrored in RTL; expands tree/group rows) | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (plain moves: `PublicProps.test.ts`; expands tree rows: `TreeData.test.ts`; group rows: `RowGrouping.test.ts`, `ServerGrouping.test.ts`; RTL: moves to the previous column, still expands: `Rtl.test.ts`; real focus: `e2e/grid.spec.ts`) |
| `Shift+ArrowUp` | move focus up (extends the range) | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`PublicProps.test.ts` (range)) |
| `Shift+ArrowDown` | move focus down (extends the range) | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done (`FillHandle.test.ts`: the range grows with Shift+ArrowDown) |
| `Shift+ArrowLeft` | move focus left (mirrored in RTL; collapses tree/group rows) (extends the range) | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (the range: `PublicProps.test.ts`; RTL: `Rtl.test.ts`, real browser `e2e/grid.spec.ts`) |
| `Shift+ArrowRight` | move focus right (mirrored in RTL; expands tree/group rows) (extends the range) | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done (`PasteClear.test.ts`: a range by Shift+ArrowRight; RTL mirrored: `Rtl.test.ts`) |
| `Home` | first column | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts` 'navigation keys'; real focus through 100,000 virtualized rows and 49 columns: `e2e/keyboard.spec.ts`) |
| `End` | last column | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts` 'navigation keys'; real focus through 100,000 virtualized rows and 49 columns: `e2e/keyboard.spec.ts`) |
| `PageUp` | one page up | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts` 'navigation keys'; real focus through 100,000 virtualized rows and 49 columns: `e2e/keyboard.spec.ts`) |
| `PageDown` | one page down | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts` 'navigation keys'; real focus through 100,000 virtualized rows and 49 columns: `e2e/keyboard.spec.ts`) |
| `Mod+Home` | first cell | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts` 'navigation keys'; real focus through 100,000 virtualized rows and 49 columns: `e2e/keyboard.spec.ts`) |
| `Mod+End` | last cell | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts` 'navigation keys'; real focus through 100,000 virtualized rows and 49 columns: `e2e/keyboard.spec.ts`) |
| `Enter` | toggle a group row, start editing, or flip a checkbox cell | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done (`CellEditing.test.ts`: starts editing, flips a checkbox; group rows with 9) |
| `F2` | start editing (editable grids only) | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done (`CellEditing.test.ts` 'F2 and double-click open the editor…') |
| `Backspace` | start editing empty, or clear a multi-cell range (editable grids only) | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done (`CellEditing.test.ts` 'Backspace opens the editor empty'; `PasteClear.test.ts` multi-cell clear) |
| `Escape` | clear a save error (editable grids only) | `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done (`CellEditing.test.ts` 'Escape on a cell with a save error clears the error') |

### 6.3 Keys handled outside the hotkeys library

| Key | Behaviour | React file | Svelte target | Status |
| --- | --- | --- | --- | --- |
| Printable character on an editable cell | Starts editing with that character (capture-phase listener on the body) | `src/DataGrid.tsx` | `src/DataGrid.svelte` | ☑ done + tested (`CellEditing.test.ts`, `EditingUi.test.ts`) |
| Paste event | Pastes TSV through the browser's paste event (no clipboard permission); `hotkeys.bindings.paste` can only be `null` | `src/DataGrid.tsx` | same | ☑ done + tested (`PasteClear.test.ts`) |
| ContextMenu, Shift+F10 | Opens the cell menu on the focused cell (`cellContextMenu`) | `src/DataGrid.tsx` | same | ☑ done + tested (`Menus.test.ts`: cell (both keys) and header; the Shift+F10 twin after arrow navigation: `CellMenu.test.ts`) |
| Space, arrows, Escape on the row-drag grip | Lift, move, drop, cancel a row | `src/features/rowDrag/useRowDrag.ts` | `useRowDrag.svelte.ts` | ☑ done + tested (`RowDrag.test.ts`, `RowDragUi.test.ts`; grip skipped by hotkeys `run`) |
| Space / Enter on a header | Lift a column (dnd-kit) / sort | `src/features/dnd/HeaderDndContext.tsx`, `Header/HeaderCell.tsx` | `HeaderDndContext.svelte`, `HeaderCell.svelte` | ☑ done + tested (`ColumnDrag.test.ts`: Space lifts, Enter sorts, locked columns stay; real sort and keyboard move: `e2e/grid.spec.ts` 'sorts with Enter on a focused header', 'keyboard drag and drop') |
| Enter, Shift+Enter, Tab, Shift+Tab, Escape in an editor | Commit and move, cancel | `src/features/editing/CellEditor.tsx` | `CellEditor.svelte` | ☑ done (`CellEditing.test.ts`: Enter/Shift+Enter, Tab, Escape; `RowEditing.test.ts`; `EditingUi.test.ts`) |
| Menu keys (arrows, Home, End, Escape, typeahead) | Menu navigation | `src/components/Menu/Menu.tsx` | `Menu.svelte` | ☑ done + tested (`Menus.test.ts`; React has no typeahead either, so none here) |

---

## 7. Feature behaviours

Each row is ported from the named React source and verified by the tests in §9 (component) and §10 (e2e).

| Area | Behaviour (as React implements it) | React source | Svelte target | Status |
| --- | --- | --- | --- | --- |
| **Data modes** | Client `data`; server `fetchPage` (infinite); `dataSource`; tree data; server grouping. `manualSorting`/`manualFiltering` default to true for server data; `loadMoreThreshold` (10); `onScrollEnd` once at the end; rows held in `$state.raw`, never deep-proxied | `core/useDataGrid.ts, features/infinite` | `core/useDataGrid.svelte.ts, features/infinite` | ☑ done + tested (client: `DataGrid.test.ts`; `fetchPage`: `useInfiniteRows.test.ts`, `e2e/grid.spec.ts` 'infinite scroll loads more rows'; `dataSource`: `PublicProps.test.ts` 'dataSource'; tree: `TreeData.test.ts`; server grouping: `ServerGrouping.test.ts`; server sorting and filtering by default: `PublicProps.test.ts` 'server data sorts and filters on the server by default' (3); `loadMoreThreshold` default: `ApiRenames.test.ts` 'loadMoreThreshold defaults to 10 rows'; `onScrollEnd` once: `PaginationUi.test.ts`; rows never proxied: `contracts/table.test.ts`, `RowDrag.test.ts` 'keyboard: pick up, move down, drop' (callback rows are the app's objects)) |
| **Pagination** | Pager, `pageSizeOptions`, `pageSize` 25 with pagination, page index sent to `fetchPage`, back to page 1 on query change, clamps past the end, focus kept on page change, dev warning and ignored with `fetchGroups`/`dataSource` | `features/pagination, core/useDataGrid.ts` | `features/pagination/Pager.svelte` | ☑ done + tested (`Pagination.test.ts` 25/25, `PaginationUi.test.ts`, `FillHandle.test.ts` paged Mod+D; D42) |
| **Virtualization** | Rows and columns, `overscan` 8, `columnOverscan` 2, `dynamicRowHeight` (forced on with `renderDetail`), `scrollToRow`, `scrollPaddingEnd` from measured sticky stacks, skeleton rows while loading more | `features/virtual, components/Body/VirtualBody.tsx` | `useGridVirtualizer.svelte.ts (store adapter, trap 1), VirtualBody.svelte` | ☑ done + tested (rows and columns window, scroll, new data: `Virtualization.test.ts`; rows measure themselves while a detail is open (`dynamicRowHeight` forced on): `MasterDetail.test.ts`; columns windowed while scrolling in a real browser: `e2e/grid.spec.ts` 'pins a column from the header menu…'; `scrollToRow`: `PaginationUi.test.ts`; scroll padding under the sticky stacks in a real browser: `e2e/pinned-rows.spec.ts` 'the focused row is never hidden under the pinned rows'; skeleton rows while loading more: `PublicProps.test.ts` 'skeleton rows follow the loaded rows while more rows load', 'fetchPage shows the skeleton rows and "Loading more"…') |
| **Sorting** | Click and Enter sort, Shift for multi-sort in priority order, `sortable: false`, `sortDescFirst: false`, `onSortChange`, sort indicator with priority | `features/sort, core/useDataGrid.ts` | `features/sort` | ☑ done + tested (`DataGridBehaviour.test.ts` sorting block, `SortIndicator.test.ts`) |
| **Filtering** | Text/number/date/set filters with object values `{ kind, op, value }`, floating filter row (debounced), quick search (debounced), filter chips, `getFilterOptions` with abort and the other columns' filters, set options derived on the client, `null` never matches a number filter, set-filter options rebuilt only on React's keys | `features/filter` | `features/filter` | ☑ done + tested (`Filters.test.ts`, `NumberDateFilters.test.ts`, `filterFns.test.ts`, `DataGridBehaviour.test.ts`, `Sidebar.test.ts`) |
| **Columns** | Header groups (a column outside any group spans every header row, centred), drag reorder with `movable`/`lockPosition`/same-parent rule, cross-pin-zone moves for top-level columns, resize (throttled 16 ms) and debounced `onColumnSizingChange` (200 ms), autosize, pin and cycle, show/hide, per-column alignment, `defaultColumn` (150/48/1000), system columns | `core/columnTree.ts, core/columns.ts, features/dnd, features/resize` | `same folders` | ☑ done + tested (groups, drag reorder: group 1; resize, autosize, `onColumnSizingChange`, pinned regions: `Resizing.test.ts`, `Pinning.test.ts`, `ApiRenames.test.ts`; pin/hide/align UI with menus and sidebar, groups 5; real pointer and keyboard drags (same-parent rule, whole groups, locked column), resize drag, header-menu pin, spanning header: `e2e/grid.spec.ts`; cross-pin-zone moves: `HeadlessMembers.test.ts` 'cross-pin-zone moves' (2) and `e2e/grid.spec.ts` 'a top-level column dropped on a pinned one moves into that pin zone'; Enter on a lifted header drops and sorts it: `ColumnDrag.test.ts`, `e2e/grid.spec.ts`; the others don't slide aside mid-drag, D51) |
| **Fit columns** | `fitColumns` on first render and on width or visible-column change (ResizeObserver), within min/max, `meta.fit: false`, no undo steps; `sizeColumnsToFit` records one; `scrollbar-gutter: stable`; floor of a block child's width (high-DPI) | `DataGrid.tsx, core/columnTree.ts (`fitWidths`)` | `DataGrid.svelte` | ☑ done + tested (`FitColumns.test.ts`, `Resizing.test.ts`; refit on resize: `e2e/fit-columns.spec.ts`; `scrollbar-gutter` and high-DPI floor: `e2e/fit-scrollbars.spec.ts`) |
| **Grid size** | `height` (480) and `width` (`'100%'`), numbers become px, `box-sizing: border-box`, works in a flex row | `DataGrid.tsx` | `DataGrid.svelte` | ☑ done + tested (`height`/`width`/`box-sizing` tested in `DataGrid.test.ts`; the flex-row case: `e2e/grid-size.spec.ts`) |
| **Column colours** | `meta.headerBgColor`, `meta.cellBgColor` (colour or function of value and source row), not on group rows or totals, hover/selection/range paint over it | `components/Body/Cell.tsx, Header/HeaderCell.tsx` | `Cell.svelte, HeaderCell.svelte` | ☑ done + tested (`ColumnColors.test.ts` 5/5, including group rows and footer totals; paint order with hover and selection: `e2e/column-colors.spec.ts`) |
| **Column renaming** | `columnRenaming`: **Rename column** in the header menu or `F2`; `config.columnLabels`; used in menus, filters and exports; `meta.renamable` locks | `components/Header/RenameInput.tsx, HeaderCell.tsx` | `RenameInput.svelte, HeaderCell.svelte` | ☑ done + tested (`ColumnRename.test.ts`, `e2e/column-renaming.spec.ts`) |
| **Header menu** | Sort/pin/align/hide/group/autosize/size-to-fit/reset items, `getContextMenuItems` (`kind: 'header'`), keyboard-operable `menuitem`/`menuitemcheckbox`, popover focus on open and again in a frame | `components/Header/HeaderMenu.tsx, components/Menu` | `HeaderMenu.svelte, Menu/*.svelte` | ☑ done + tested (sort, filter, pin, align, size, size-to-fit, hide, reset, `getContextMenuItems`, keys, shortcuts: `DataGridBehaviour.test.ts`, `FitColumns.test.ts`, `Menus.test.ts`; group-by item and the tree column's expand/collapse all: `Menus.test.ts` 'header menu items that depend on the grid' (3)) |
| **Cell menu** | `cellContextMenu`: right-click, ContextMenu key or Shift+F10; copy, copy with headers, filter by value; `getContextMenuItems` (`kind: 'cell'`); `onCellContextMenu` presence suppresses the browser menu | `features/menu/CellMenu.tsx` | `features/menu/CellMenu.svelte` | ☑ done (right-click, ContextMenu/Shift+F10, copy, copy with headers, range copy, filter by value (not on group rows), export items, `getContextMenuItems`, `onCellContextMenu`: `CellMenu.test.ts` 11/11, `Menus.test.ts`, `Export.test.ts`) |
| **Sidebar** | AG Grid-style panels: always-shown button strip (unless `sidebar.buttons: false`), one panel at a time with header and close button, Columns (tree with reorder, visibility, pin) / Filters / Views panels, row-groups section, `position`, `tabs`, `defaultTab`, flags, `complementary` landmark only while open, focus return to the opener | `components/Sidebar` | `components/Sidebar` | ☑ done + tested (strip, panels, close and focus return, Columns tree visibility/pin/align/search/reset, Filters panel, `position`, `tabs`, `defaultTab`, flags, landmark only while open: `SidebarTabs.test.ts` 15/18, `Sidebar.test.ts`, `ExternalControls.test.ts`; row-groups section: `RowGrouping.test.ts`, `I18n.test.ts`; Views panel content: `ViewsPanel.test.ts`, `Views.test.ts`; tree drag by pointer: `e2e/grid.spec.ts` 'the sidebar column tree reorders columns by pointer drag'; the grip's ARIA: `DndAccessibility.test.ts`) |
| **Toolbar** | Search, views, undo/redo, density, export, shortcuts; `showToolbar`; `toolbar` snippet gets the default toolbar; `toolbarControls` (only search by default; hidden controls' shortcuts still work); deprecated `sidebarToggle` warns once | `components/Toolbar` | `components/Toolbar` | ☑ done + tested (search, undo/redo, density, `showToolbar`, `toolbar` snippet: `Toolbar.test.ts`, `ToolbarControls.test.ts`; views: `SidebarTabs.test.ts`, `Views.test.ts`; export: `Export.test.ts`; shortcuts button and title hints: `ShortcutsDialog.test.ts`, `ToolbarControls.test.ts` 5/5; hidden controls' shortcuts: `ToolbarControls.test.ts` 'the export shortcut still opens the export menu when its button is hidden'; deprecated `sidebarToggle`: `Sidebar.test.ts` 'warns once that it does nothing') |
| **External controls** | `setSearch`, `openSidebar(tab)`, `closeSidebar`, `openShortcuts`, live `views` object whose actions commit at once | `DataGrid.tsx` | `DataGrid.svelte` | ☑ done + tested (`ExternalControls.test.ts` 8/8) |
| **Selection** | none/single/multiple; checkbox column rules (`checkboxSelection` unset vs `true`); `isRowSelectable`; select all across pages (`mode: 'all'`) with the status banner; tri-state for tree and groups; group rows stand for their leaves; `onSelectionChange(state, rows)` built only when set; O(1) per-row check state | `features/selection, features/grouping/groupSelection.ts, core/useDataGrid.ts` | `features/selection` | ☑ done + tested (`Selection.test.ts`, `RowGrouping.test.ts`, `TreeData.test.ts`, `TreeDataUi.test.ts`, `selectionPerf.test.ts`) |
| **Cell range and clipboard** | Range by drag, Shift+click, Shift+arrows; copy as TSV (range → selected rows → focused cell); `copyHeaders`; data rows in display order (collapsed groups included) | `features/range, DataGrid.tsx` | `features/range, DataGrid.svelte` | ☑ done + tested (`Selection.test.ts`, `FillHandle.test.ts`, `PasteClear.test.ts`, `RowGrouping.test.ts` (the Mod+C key itself: §6.1 `copy`); real drag and clipboard: `e2e/grid.spec.ts` 'copies a cell range as TSV', real paste: `e2e/editing.spec.ts`) |
| **Editing** | Built-in editors text/number/select/date/checkbox and custom components; `editable` bool/fn; `validate`; `valueParser` (locale numbers); typing starts an edit with `initialText`; F2/Enter; Enter/Shift+Enter/Tab/Shift+Tab move (snapshot of rows as last rendered, trap 5); Escape cancels; async save with saving/saved/error and revert on reject; row mode batch save; `focusout` during unmount ignored (trap 4) | `features/editing` | `features/editing` | ☑ done (`CellEditing.test.ts` 25/25, `RowEditing`, `EditingReviewFixes`, `EditingDataModes`, `EditingUi.test.ts`; D36) |
| **Paste and clear** | Paste TSV at the range or focus, validated per value; Delete clears the range; Backspace clears a multi-cell range; batches through `onCellsEdit` or per-cell `onCellEdit` | `features/editing/pastePlan.ts, useCellEditing.ts` | `features/editing` | ☑ done (`PasteClear.test.ts` 8/8) |
| **Fill handle** | Corner handle drag, Mod+D fills down, one undo step, `source: 'fill'`, `classNames.fillHandle` | `features/fill` | `features/fill` | ☑ done (`FillHandle.test.ts` 17/18; the paged Mod+D twin with 14; real handle drag and Ctrl+D: `e2e/fill-handle.spec.ts`) |
| **Undo and redo** | One timeline for edits and layout (sequence counter); toolbar, hotkeys and ref; "row is gone" decided from the data source; search coalesces | `features/editing/editHistory.ts, features/persistence/useGridConfig.ts` | `same` | ☑ done (`EditUndo.test.ts` 11/11, `HeadlessHistory.test.ts`, toolbar `Toolbar.test.ts`; ref undo/redo) |
| **Row grouping and aggregation** | Group panel drop zone (`showGroupPanel`, `groupPanelSize`, `groupPanelHeight`); a header lands where it is dropped among the chips; chips reorder by pointer or keyboard and are removed by dragging out, with announcements; group from menu or sidebar; `groupDefaultExpanded`; "(Blank)" group; built-in and custom aggregations; footer totals; off with `treeData`/`renderDetail`; `toggleGroupRow` | `features/grouping` | `features/grouping` | ☑ done + tested (group rows, aggregates, (Blank), counts, panel and chips, sizes, sidebar section, header menu, selection through groups, export of collapsed groups, undo: `RowGrouping.test.ts` 26/26; a header dropped onto the panel and among the chips, chips reordered by pointer and keyboard, dragged out, and their announcements: `e2e/grouping.spec.ts`; D37) |
| **Server grouping** | `fetchGroups` level by level and paged, group status rows that fetch when they mount (render-driven), last level loads rows through `fetchPage` + `groupKeys`, aggregates from the server, `JSON.stringify(path)` keys, `serverGroupExpandingFeature`, cursors compared by value | `features/grouping/useServerGroups.ts, serverGroups.ts, GroupStatusRow.tsx` | `features/grouping` | ☑ done (`ServerGrouping.test.ts` 36/36: level-by-level loading, render-driven paging, aggregates, Retry, states, request cap, stuck cursors, headless toggles) |
| **Tree data** | Three input styles, filler rows, `defaultExpanded`/`isOpenByDefault`, `excludeChildrenWhenFiltering`, `selectDescendants`, child count, `renderLabel` snippet, aggregates through `SET_LEAF_READER`, `treegrid` keyboard and `aria-level` | `features/tree` | `features/tree` | ☑ done + tested (`TreeData.test.ts`, `TreeDataUi.test.ts`, `treeData.test.ts`) |
| **Master-detail** | Expand column, `hasDetail`, `detailHeight` auto/fixed, `detailExpandMode`, `onDetailExpandedChange`, `setDetailExpanded`, keyboard into and out of the panel, nested grids (bounded `[data-dg-detail]` checks), `aria-expanded` on the button, panel in a spanning `gridcell`, gone rows forgotten | `features/detail` | `features/detail` | ☑ done + tested (`MasterDetail.test.ts`, `MasterDetailUi.test.ts`; measured `auto` height, Tab into a panel and Escape out, a nested grid's own keys and axe with a panel open in a real browser: `e2e/master-detail.spec.ts`) |
| **Row drag** | Grip per row, pointer and keyboard (Space + arrows), drop before/after/inside (tree), `canDropRow`, no drop into own descendants, disabled while sorted or grouped, drag preview, auto-scroll, announcements, large grids stay fast | `features/rowDrag` | `features/rowDrag` | ☑ done + tested (`RowDrag.test.ts` 22/22, `RowDragUi.test.ts` 19; auto-scroll in jsdom; real pointer drags with the preview, edge auto-scroll, the keyboard and a drop inside a tree folder: `e2e/row-drag.spec.ts`; D40) |
| **Pinned rows** | `pinnedTopRows`/`pinnedBottomRows`: sticky, rendered with column renderers, excluded from sort/filter/paging/selection/editing/export; totals inside the bottom block | `features/pinnedRows` | `features/pinnedRows` | ☑ done + tested (`PinnedRows.test.ts` 7/7, `PinnedRowsUi.test.ts` 9, `useStickyStacks.svelte.test.ts` 3; real sticky scrolling, sideways alignment and the focused row kept clear of the pinned rows: `e2e/pinned-rows.spec.ts`; D41) |
| **Export** | CSV and XLSX (lazy `write-excel-file`), scope selected/loaded/all, `fetchAllForExport` with progress and cancel, `exportable`, `exportValue`, `valueFormatter`, header group rows, collapsed groups export their leaves, export menu, `onExport` with the resolved scope | `features/export, DataGrid.tsx` | `features/export, DataGrid.svelte` | ☑ done + tested (`Export.test.ts`, `RowGrouping.test.ts` (the Mod+E key: §6.1 `export`)) |
| **Persistence and views** | `storage` (sync/async), `storageKey`, `configVersion` + `migrate`, `SCHEMA` migrations, `upgradeSchema` before merge, `exportConfig`/`importConfig`, built-in read-only views, default view applied after hydration, `configsEqual` ignoring `schemaVersion`, views panel (compact rows, tags, modified dot, rename, two-click delete), no storage on the server; a config saved by the React grid loads unchanged | `features/persistence, components/Sidebar/ViewsPanel.tsx` | `features/persistence` | ☑ done (`Persistence.test.ts`, `ViewsPanel.test.ts`, `Views.test.ts`, the Phase 3 `config`/`useGridConfig`/`views` twins, `headless.test.ts` ('does not read or write storage') and `ssr.test.ts` for storage on the server; the rename blur in real Chrome waits for the Phase 6 e2e; D35) |
| **Keyboard and accessibility** | `role=grid`/`treegrid`; `aria-rowindex`/`colindex`/`rowcount`/`colcount`/`selected`/`expanded`/`level`/`busy`/`multiselectable`; roving focus moved in rAF; Home/End/PageUp/PageDown; shortcuts dialog with platform-formatted keys; `Announcer` rendered only when something announces; `aria-label` from the locale; no always-rendered named landmarks | `DataGrid.tsx, features/hotkeys, components/Announcer.tsx, components/Overlay/ShortcutsDialog.tsx` | `same` | ☑ done + tested (each attribute against React's values, the Announcer and landmarks: `Accessibility.test.ts`; keys: `Hotkeys.test.ts`; dialog: `ShortcutsDialog.test.ts`; real focus: `e2e/keyboard.spec.ts`; axe on React's pages: `e2e/a11y.spec.ts`; RTL arrows: `Rtl.test.ts`, `e2e/grid.spec.ts`) |
| **Hotkey isolation** | Shortcuts filtered by target, never `stopPropagation`; two grids on a page and a grid in a detail panel never answer each other's keys (trap 3) | `features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | ☑ done + tested (`Hotkeys.test.ts` 'hotkey isolation': two grids, a nested grid both ways, a key the nested grid leaves alone; `MasterDetail.test.ts`; real page: `e2e/keyboard.spec.ts`) |
| **Overlays and states** | Loading skeleton (8 rows, 12 columns), `loadingState`, empty state, error state with retry (also below loaded rows), busy flags, footer row count (tree-aware) and selection count | `components/Overlay, DataGrid.tsx` | `components/Overlay, DataGrid.svelte` | ☑ done + tested (skeleton 8 rows and at most 12 columns, `loadingState`, error with retry, error below loaded rows, footer selection count: `PublicProps.test.ts` 'loading and error states'; empty: `DataGridBehaviour.test.ts`; busy: `Accessibility.test.ts`, `RowEditing.test.ts`; tree-aware footer count: `TreeData.test.ts`, `Pagination.test.ts`; server-grouping empty and error states: `ServerGrouping.test.ts`) |
| **Render errors** | Per-cell boundary, error mark, `onRenderError(error, { rowId, columnId })` | `components/Body/CellErrorBoundary.tsx` | ``<svelte:boundary>` in CellErrorBoundary.svelte` | ☑ done + tested (`DataGridBehaviour` CellErrorBoundary block; resets only a failed cell, D29) |
| **Portals** | Menus, popovers, the shortcuts dialog and the drag preview render into the grid's own portal element, so theme variables apply | `components/Menu/Popover.tsx, DataGrid.tsx` | `portal attachment (D9)` | ☑ done + tested (popovers: `Filters.test.ts` portal and sole-node tests, D31; header and cell menus: `Menus.test.ts` "the header menu and the cell menu open inside the grid root's portal element…"; shortcuts dialog: `ShortcutsDialog.test.ts`; drag preview: `RowDrag.test.ts` 'the preview renders in the grid portal element, inside the root') |
| **i18n and RTL** | `locale` merged over `en`; `dir="rtl"` mirrors layout, arrow keys and resize direction | `features/i18n, DataGrid.tsx` | `features/i18n` | ☑ done + tested (`I18n.test.ts`, `Rtl.test.ts`, `Resizing.test.ts` RTL drag, `DataGridBehaviour` RTL twins, `ssr/i18n.test.ts`; real browser: pinned side, arrows, Shift+arrows, End/Home scrolling and resize drag in `e2e/grid.spec.ts`; D48) |
| **Theming** | `theme` (full or overrides with `base`), presets, `colorMode`, densities, `rowHeight` override, `--dg-*` variables on the root, theme provider context | `theme/*` | `theme/*` | ☑ done + tested (`Theming.test.ts`, `ThemeProvider.test.ts`, `ssr/theming.test.ts`, `misc.test.ts`, `PublicProps.test.ts`) |
| **SSR** | No DOM, storage or fetch while rendering on the server; renders client, server, grouped, RTL and themed grids; hydrates without mismatch | `tests/ssr/ssr.test.tsx` | `tests/ssr (`svelte/server`)` | ☑ done + tested (`ssr.test.ts` 5/5 with the real grid; a localized RTL grid and no `dir` when unset: `ssr/i18n.test.ts`; themed: `ssr/theming.test.ts`; hydration of the real `DataGrid` compared with its server HTML in a browser, in CI: `e2e/spikes/hydration.spec.ts` (`/spikes/hydration` renders the grid in `ExampleFrame`; docs pages are left out because the virtualizer re-measures after hydrating)) |
| **Performance** | Throttled scroll and pointer handlers, debounced saves and callbacks, O(1) per-row checks, no option objects rebuilt per row (trap 7), bench budgets | `bench/run.ts` | `bench/run.ts` | ☑ done + tested (`bench/run.ts` copied (drift `patch`: the package name in its comment), `pnpm --filter @gridwise/svelte bench` in CI: all 11 cases under React's budgets, `repoWiring.test.ts`; throttle and debounce: `contracts/pacer.test.ts`, `useGridConfig.test.ts` 'debounces writes…', the debounced search and filter twins; O(1) rows: `selectionPerf.test.ts`; trap 7: `RowDrag.test.ts` 'lifting a row in a large grid stays fast'; D19 budgets) |
| **Dev warnings** | `warnOnce`: pagination ignored, grouping server data without `fetchGroups`, deprecated `sidebarToggle`, invalid paste binding; prefix `[svelte-gridwise]` | `core/warnOnce.ts` | `core/warnOnce.svelte.ts` | ☑ done + tested (deprecated `sidebarToggle`: `Sidebar.test.ts`; grouping server data without `fetchGroups`: `ServerGrouping.test.ts`; paste binding: `PasteClear.test.ts` 'a paste binding other than null or Mod+V warns once…'; pagination: `Pagination.test.ts` 'pagination with fetchGroups is ignored and warns once', 'pagination with dataSource' (1); none in production: `warnOnceProduction.test.ts`) |

---

## 8. Source files (React `packages/datagrid/src` → Svelte)

`.tsx` components become `.svelte` files with the same base name in the same folder; hook files become `.svelte.ts`
(runes); pure modules are copied and tracked by the drift check. 29 files are byte-identical copies and
8 differ only in the `@tanstack/react-table` import.

| React file | Svelte target | How | Status |
| --- | --- | --- | --- |
| `src/DataGrid.tsx` | `src/DataGrid.svelte` | rewrite as component | ☑ done + tested (every group landed; the component suites in `tests/components/`, its ref members: `types/DataGridRefExports.test.ts`) |
| `src/headless.ts` | `src/headless.ts` | patch in Phase 3: re-exports `createDataGrid` (D1) and the hooks; not byte-identical | ☑ done + tested (drift patch: createDataGrid; publicSurface) |
| `src/index.ts` | `src/index.ts` | rewrite (drift `exempt`): `.svelte` exports, render helpers (Q5); pure exports since Phase 2, `createDataGrid` in Phase 3 | ☑ done + tested (`publicSurface.test.ts` 'the main entry exports the documented runtime API', `entries.test.ts`, `entryExports.test.ts`) |
| `src/publicTypes.ts` | `src/publicTypes.ts` | copy in Phase 3 (re-exports types from hook files; patched if a hook moves to `.svelte.ts`) | ☑ done + tested (drift patch: `.svelte` hook paths; publicSurface, publicTypes) |
| `src/reactQuery.ts` | `src/svelteQuery.svelte.ts` | rewrite on `@tanstack/svelte-query` (`createGridInfiniteQuery`) | ☑ done + tested (SvelteQueryAdapter) |
| `src/styles.css` | `src/styles.css` | copy; header names the package (drift `patch`; Tailwind v4 `@source` already scans `.svelte`) | ☑ done + tested |
| `src/types.ts` | `src/types.ts` | patch: `ReactNode`→`Snippet`, `ComponentType`→`Component`, `React.MouseEvent`→`MouseEvent` | ☑ done + tested |
| `src/components/Announcer.tsx` | `src/components/Announcer.svelte` | rewrite as component | ☑ done + tested (`PasteClear.test.ts`, `CellEditing.test.ts`) |
| `src/components/GridContext.tsx` | `src/components/GridContext.ts` | `setContext`/`getContext` with getters | ☑ done + tested (every component test) |
| `src/components/Icons.tsx` | `src/components/Icon.svelte` | icons as snippets exported from a module script, or one file each | ☑ done + tested (`PaginationUi.test.ts`, `RowGrouping.test.ts`) |
| `src/components/layout.ts` | `src/components/layout.ts` | copy, adapter import only (drift `same` with substitution) | ☑ done + tested (through `DataGrid.test.ts`, `Virtualization.test.ts`) |
| `src/components/Body/Cell.tsx` | `src/components/Body/Cell.svelte` | rewrite as component | ☑ done + tested (`CellEditing.test.ts`, `FillHandle.test.ts`, `EditingUi.test.ts`) |
| `src/components/Body/CellErrorBoundary.tsx` | `src/components/Body/CellErrorBoundary.svelte` | rewrite as component | ☑ done + tested |
| `src/components/Body/Row.tsx` | `src/components/Body/Row.svelte` | rewrite as component | ☑ done + tested (`MasterDetail.test.ts`, `RowDragUi.test.ts`, `RowGrouping.test.ts`) |
| `src/components/Body/VirtualBody.tsx` | `src/components/Body/VirtualBody.svelte` | rewrite as component | ☑ done + tested (`RowGrouping.test.ts`, `MasterDetail.test.ts`, `ServerGrouping.test.ts`, `InfiniteCursor.test.ts`) |
| `src/components/Header/FilterRow.tsx` | `src/components/Header/FilterRow.svelte` | rewrite as component | ☑ done + tested |
| `src/components/Header/Header.tsx` | `src/components/Header/Header.svelte` | rewrite as component | ☑ done + tested (`ClassNames.test.ts`, `Menus.test.ts`) |
| `src/components/Header/HeaderCell.tsx` | `src/components/Header/HeaderCell.svelte` | rewrite as component | ☑ done + tested (`SortIndicator.test.ts`, `Resizing.test.ts`, `Filters.test.ts`, `Menus.test.ts`) |
| `src/components/Header/HeaderGroupRow.tsx` | `src/components/Header/HeaderGroupRow.svelte` | rewrite as component | ☑ done + tested (`DataGrid.test.ts`; `windowHeaders` in `HeaderGroupRow`'s sibling `windowHeaders.ts`) |
| `src/components/Header/HeaderMenu.tsx` | `src/components/Header/HeaderMenu.svelte` | rewrite as component | ☑ done + tested (`DataGridBehaviour.test.ts`, `Menus.test.ts`; items in `headerMenuItems.ts`) |
| `src/components/Menu/Menu.tsx` | `src/components/Menu/Menu.svelte` | rewrite as component | ☑ done + tested (`Menus.test.ts`; `MenuList.svelte` and `menu.ts` hold `MenuList`, `MenuEntry`, `onMenuKeyDown`) |
| `src/components/Menu/Popover.tsx` | `src/components/Menu/Popover.svelte` | rewrite as component | ☑ done + tested (filters and menus) |
| `src/components/Overlay/Overlays.tsx` | `src/components/Overlay/{Center,Loading,Empty,ErrorState}.svelte` | Empty/ErrorState/Loading as one file per component if needed | ☑ done + tested (`DataGridBehaviour.test.ts`, `ServerGrouping.test.ts`, `PublicProps.test.ts` (loading, skeleton, error)) |
| `src/components/Overlay/ShortcutsDialog.tsx` | `src/components/Overlay/ShortcutsDialog.svelte` | rewrite as component; keys through a native listener (Svelte's delegated `onkeydown` comes after the grid's hotkeys), focus in an effect (the portal move blurs what an attachment focused) | ☑ done + tested (`ShortcutsDialog.test.ts`, `CellEditing.test.ts`, `ExternalControls.test.ts`) |
| `src/components/Sidebar/ColumnsSidebar.tsx` | `src/components/Sidebar/ColumnsSidebar.svelte` | rewrite as component | ☑ done + tested (`SidebarTabs.test.ts`, `Sidebar.test.ts`, `Views.test.ts`; row-groups section: `RowGrouping.test.ts`) |
| `src/components/Sidebar/FiltersPanel.tsx` | `src/components/Sidebar/FiltersPanel.svelte` | rewrite as component | ☑ done + tested (`Sidebar.test.ts`, `ApiRenames.test.ts`) |
| `src/components/Sidebar/RowGroupsSection.tsx` | `src/components/Sidebar/RowGroupsSection.svelte` | rewrite as component | ☑ done + tested (`RowGrouping.test.ts`) |
| `src/components/Sidebar/SidebarTree.tsx` | `src/components/Sidebar/SidebarTree.svelte` | rewrite as component | ☑ done + tested (`Sidebar.test.ts`; split into `SidebarTree`, `SidebarTreeLevel`, `SidebarTreeItem`; drag in e2e, Phase 6) |
| `src/components/Sidebar/ViewsPanel.tsx` | `src/components/Sidebar/ViewsPanel.svelte` | rewrite as component | ☑ done (`ViewsPanel.test.ts` 8/8, `Views.test.ts`) |
| `src/components/Sidebar/sidebarTabs.ts` | `src/components/Sidebar/sidebarTabs.ts` | copy, byte-identical (drift `same`) | ☑ done + tested (copied, drift `same`; `SidebarTabs.test.ts`) |
| `src/components/Toolbar/Toolbar.tsx` | `src/components/Toolbar/Toolbar.svelte` | rewrite as component | ☑ done + tested (search, undo/redo, density, views, export, shortcuts, title hints: `Toolbar.test.ts`, `ToolbarControls.test.ts`, `ShortcutsDialog.test.ts`) |
| `src/core/columnTree.ts` | `src/core/columnTree.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/core/columns.ts` | `src/core/columns.ts` | copy, adapter import only (drift `same` with substitution) | ☑ done + tested |
| `src/core/features.ts` | `src/core/features.ts` | copy, adapter import only (drift `same` with substitution) | ☑ done + tested (`coreDrift.test.ts`, `ServerGrouping.test.ts`) |
| `src/core/format.ts` | `src/core/format.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/core/useDataGrid.ts` | `src/core/useDataGrid.svelte.ts` | rewrite with runes (getters in, live getters out) | ☑ done + tested (`createDataGridReactivity.svelte.test.ts`, `EditingCore.test.ts`, `HeadlessHistory.test.ts`, `headless.test.ts` and every component test) |
| `src/core/warnOnce.ts` | `src/core/warnOnce.ts` | plain `.ts` (path rule, D22): `warnOnce` and `resetWarnings` copied (drift `patch`); components warn from their own effects | ☑ done + tested (`config.test.ts`, `ComingSoon.test.ts`) |
| `src/features/detail/DetailRow.tsx` | `src/features/detail/DetailRow.svelte` | rewrite as component | ☑ done (`MasterDetail.test.ts`, `MasterDetailUi.test.ts`) |
| `src/features/detail/useMasterDetail.tsx` | `src/features/detail/useMasterDetail.ts` | rewrite (logic) + expand-column cell component | ☑ done (helpers copied as they are; `ExpandToggle.svelte` and `DetailHeader.svelte` hold React's inner components; no runes, so `.ts` (D22): `MasterDetail.test.ts`) |
| `src/features/dnd/HeaderDndContext.tsx` | `src/features/dnd/HeaderDndContext.svelte` | rewrite as component | ☑ done + tested (provider and sensors: `ColumnDrag.test.ts`, `e2e/grid.spec.ts`; group panel drop through `onHeaderDrop` and `groupInsertIndex`: `e2e/grouping.spec.ts`; announcements: `ColumnDrag.test.ts` (pick-up) and `e2e/grid.spec.ts` 'column drag announcements' (pick-up, over, drop); "Picked up column" was never written until the first self-over stopped being announced (D49); helpers in `columnDrag.ts`; React's accessibility (instructions and live region in the grid portal, immediate announcements, `useSortable`'s ARIA): `dndAccessibility.ts`, `DndLiveRegion.svelte`, `DndAccessibility.test.ts`, D14; Enter on a lifted header sorts from one window capture listener per drag context, `dropKeys.ts`: `ColumnDrag.test.ts` 'a grid with many headers adds one window keydown listener per drag context, not one per header') |
| `src/features/editing/CellEditor.tsx` | `src/features/editing/CellEditor.svelte` | rewrite as component | ☑ done (the group 8 twins, `EditingUi.test.ts`) |
| `src/features/editing/editHistory.ts` | `src/features/editing/editHistory.ts` | copy, byte-identical (drift `same`) | ☑ done + tested (`EditUndo.test.ts`, `EditingReviewFixes.test.ts`) |
| `src/features/editing/overlay.ts` | `src/features/editing/overlay.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/features/editing/parse.ts` | `src/features/editing/parse.ts` | patch: `EditorKind` uses Svelte `Component` | ☑ done + tested |
| `src/features/editing/pastePlan.ts` | `src/features/editing/pastePlan.ts` | copy, adapter import only (drift `same` with substitution) | ☑ done + tested |
| `src/features/editing/useCellEditing.ts` | `src/features/editing/useCellEditing.svelte.ts` | rewrite with runes (getters in, live getters out) | ☑ done + tested (`EditingCore.test.ts`, `CellEditing.test.ts`, `EditUndo.test.ts`, `EditingUi.test.ts`, `RowEditing.test.ts`) |
| `src/features/export/ExportMenu.tsx` | `src/features/export/ExportMenu.svelte` | rewrite as component | ☑ done + tested (`Export.test.ts`) |
| `src/features/export/buildExportTable.ts` | `src/features/export/buildExportTable.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/features/export/exportCsv.ts` | `src/features/export/exportCsv.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/features/export/exportExcel.ts` | `src/features/export/exportExcel.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/features/export/exportModel.ts` | `src/features/export/exportModel.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/features/fill/planFill.ts` | `src/features/fill/planFill.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/features/fill/useFillHandle.ts` | `src/features/fill/useFillHandle.svelte.ts` | rewrite with runes (getters in, live getters out) | ☑ done (`FillHandle.test.ts`) |
| `src/features/filter/ColumnFilter.tsx` | `src/features/filter/ColumnFilter.svelte` | rewrite as component | ☑ done + tested |
| `src/features/filter/FilterChips.tsx` | `src/features/filter/FilterChips.svelte` | rewrite as component | ☑ done + tested |
| `src/features/filter/GlobalSearch.tsx` | `src/features/filter/GlobalSearch.svelte` | rewrite as component | ☑ done + tested |
| `src/features/filter/filterFns.ts` | `src/features/filter/filterFns.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/features/filter/filters/DateFilter.tsx` | `src/features/filter/filters/DateFilter.svelte` | rewrite as component | ☑ done + tested |
| `src/features/filter/filters/NumberFilter.tsx` | `src/features/filter/filters/NumberFilter.svelte` | rewrite as component | ☑ done + tested |
| `src/features/filter/filters/SetFilter.tsx` | `src/features/filter/filters/SetFilter.svelte` | rewrite as component | ☑ done + tested |
| `src/features/filter/filters/TextFilter.tsx` | `src/features/filter/filters/TextFilter.svelte` | rewrite as component | ☑ done + tested |
| `src/features/filter/filters/shared.tsx` | `src/features/filter/filters/shared.svelte` | rewrite as component | ☑ done + tested |
| `src/features/grouping/FooterTotals.tsx` | `src/features/grouping/FooterTotals.svelte` | rewrite as component | ☑ done (`ServerGrouping.test.ts`, `ColumnColors.test.ts`) |
| `src/features/grouping/GroupPanel.tsx` | `src/features/grouping/GroupPanel.svelte` | rewrite as component | ☑ done + tested (panel, chips, sizes, remove, Expand/Collapse all: `RowGrouping.test.ts`; pointer and keyboard chip drags, drag-out removal and the announcements: `e2e/grouping.spec.ts`; `GroupChip.svelte` is its own component, as in Vue) |
| `src/features/grouping/GroupRow.tsx` | `src/features/grouping/GroupRow.svelte` | rewrite as component | ☑ done (`RowGrouping.test.ts`, `ServerGrouping.test.ts`; cells in `GroupCells.svelte`) |
| `src/features/grouping/GroupStatusRow.tsx` | `src/features/grouping/GroupStatusRow.svelte` | rewrite as component | ☑ done (`ServerGrouping.test.ts`: loading, Retry, paging on mount) |
| `src/features/grouping/aggregations.ts` | `src/features/grouping/aggregations.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/features/grouping/groupInsertIndex.ts` | `src/features/grouping/groupInsertIndex.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/features/grouping/groupSelection.ts` | `src/features/grouping/groupSelection.ts` | copy, adapter import only (drift `same` with substitution) | ☑ done (copied, drift-checked; `RowGrouping.test.ts`, `ServerGrouping.test.ts`) |
| `src/features/grouping/serverGroups.ts` | `src/features/grouping/serverGroups.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/features/grouping/toggleGroup.ts` | `src/features/grouping/toggleGroup.ts` | copy, adapter import only (drift `same` with substitution) | ☑ done (copied, drift-checked; `RowGrouping.test.ts`, `ServerGrouping.test.ts`) |
| `src/features/grouping/useRowGrouping.ts` | `src/features/grouping/useRowGrouping.ts` | copy, adapter import only (drift `same` with substitution) | ☑ done (copied, drift-checked; `RowGrouping.test.ts`, `ServerGrouping.test.ts`) |
| `src/features/grouping/useServerGroups.ts` | `src/features/grouping/useServerGroups.svelte.ts` | rewrite with runes (getters in, live getters out) | ☑ done (`ServerGrouping.test.ts` 36/36) |
| `src/features/hotkeys/useGridHotkeys.ts` | `src/features/hotkeys/useGridHotkeys.ts` | plain `.ts` (D22): `defaultHotkeys`, `resolveHotkeys`, types since Phase 2 (drift `patch`); the attachment in Phase 4 | ☑ done + tested (registration ported in group 8 as two attachments, D36; drift patch rewritten; every action's default key, `bindings` override, `null` and `enabled: false`: `Hotkeys.test.ts`, group 16) |
| `src/features/i18n/LocaleProvider.tsx` | `src/features/i18n/LocaleProvider.ts` | plain `.ts` (D22): `mergeLocale` since Phase 2; context helpers (`setContext`/`getContext`, D6) in Phase 4 | ☑ done + tested (`misc.test.ts` (mergeLocale); the `locale` prop: `ServerGrouping.test.ts`, `CellEditing.test.ts`) |
| `src/features/i18n/locales/en.ts` | `src/features/i18n/locales/en.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/features/infinite/useInfiniteRows.ts` | `src/features/infinite/useInfiniteRows.svelte.ts` | rewrite with runes (getters in, live getters out) | ☑ done + tested (useInfiniteRows twin) |
| `src/features/menu/CellMenu.tsx` | `src/features/menu/CellMenu.svelte` | rewrite as component | ☑ done + tested (`CellMenu.test.ts`, `Menus.test.ts`, `Export.test.ts`; group rows with group 9) |
| `src/features/pagination/Pager.tsx` | `src/features/pagination/Pager.svelte` | rewrite as component | ☑ done + tested |
| `src/features/persistence/config.ts` | `src/features/persistence/config.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/features/persistence/storageAdapters.ts` | `src/features/persistence/storageAdapters.ts` | copy, byte-identical (drift `same`) | ☑ done (copied, drift-checked; `Persistence.test.ts` and the Phase 3 twins) |
| `src/features/persistence/useGridConfig.ts` | `src/features/persistence/useGridConfig.svelte.ts` | rewrite with runes (getters in, live getters out) | ☑ done + tested (useGridConfig twin) |
| `src/features/persistence/views.ts` | `src/features/persistence/views.ts` | view helpers and `ViewsApi` since Phase 2 (drift `patch`); the hook in Phase 3 (plain `.ts`, or a `.svelte.ts` sibling if it needs runes, D22) | ☑ done + tested (helpers here; `useViews` in `views.svelte.ts`, D22; views twin) |
| `src/features/pinnedRows/PinnedRows.tsx` | `src/features/pinnedRows/PinnedRows.svelte` | rewrite as component | ☑ done + tested |
| `src/features/pinnedRows/useStickyStacks.ts` | `src/features/pinnedRows/useStickyStacks.svelte.ts` | rewrite with runes (getters in, live getters out) | ☑ done + tested (`useStickyStacks.svelte.test.ts`) |
| `src/features/range/clipboard.ts` | `src/features/range/clipboard.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/features/range/useCellRange.ts` | `src/features/range/useCellRange.ts` | copy, adapter import only (drift `same` with substitution) | ☑ done + tested |
| `src/features/resize/ResizeHandle.tsx` | `src/features/resize/ResizeHandle.svelte` | rewrite as component | ☑ done + tested (`Resizing.test.ts`) |
| `src/features/rowDrag/DragColumn.tsx` | `src/features/rowDrag/DragColumn.ts` | column factory using `renderComponent(...)` of small `.svelte` cells | ☑ done + tested (`DragColumn.ts` + `DragHandle.svelte` + `DragHeader.svelte`) |
| `src/features/rowDrag/RowDragPreview.tsx` | `src/features/rowDrag/RowDragPreview.svelte` | rewrite as component | ☑ done + tested |
| `src/features/rowDrag/dropSlots.ts` | `src/features/rowDrag/dropSlots.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/features/rowDrag/useRowDrag.ts` | `src/features/rowDrag/useRowDrag.svelte.ts` | rewrite with runes (getters in, live getters out) | ☑ done + tested |
| `src/features/selection/SelectionColumn.tsx` | `src/features/selection/SelectionColumn.ts` | column factory using `renderComponent(...)` of small `.svelte` cells | ☑ done + tested (`Selection.test.ts`; `Checkbox.svelte`, `SelectAllCheckbox.svelte`, `RowCheckbox.svelte`) |
| `src/features/selection/useRowSelection.ts` | `src/features/selection/useRowSelection.ts` | helpers and `RowSelectionApi` since Phase 2 (drift `patch`); the hook in Phase 3 (plain `.ts`, or a `.svelte.ts` sibling if it needs runes, D22) | ☑ done + tested (helpers here; the hook in `useRowSelection.svelte.ts`, D22; selection twin) |
| `src/features/sort/SortIndicator.tsx` | `src/features/sort/SortIndicator.svelte` | rewrite as component | ☑ done + tested (`SortIndicator.test.ts`) |
| `src/features/tree/treeColumns.tsx` | `src/features/tree/treeColumns.ts` | rewrite (column factory) + `TreeCell.svelte` | ☑ done (`TreeData.test.ts`, `TreeDataUi.test.ts`; `TreeCell.svelte` gets the locale through `getLocale`, D38) |
| `src/features/tree/treeData.ts` | `src/features/tree/treeData.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/features/tree/useTreeData.ts` | `src/features/tree/useTreeData.svelte.ts` | rewrite with runes (getters in, live getters out) | ☑ done (`TreeData.test.ts`, `TreeDataUi.test.ts`, `EditingCore.test.ts`) |
| `src/features/virtual/useGridVirtualizer.ts` | `src/features/virtual/useGridVirtualizer.svelte.ts` | rewrite with runes (getters in, live getters out) | ☑ done + tested (`Virtualization.test.ts`, `PaginationUi.test.ts`, `PublicProps.test.ts`) |
| `src/theme/ThemeProvider.tsx` | `src/theme/ThemeProvider.svelte` | component, exported as `DataGridThemeProvider` (D6); context helpers in `theme/ThemeProvider.ts` | ☑ done + tested (`ThemeProvider.test.ts`, `ssr/theming.test.ts`) |
| `src/theme/tokens.ts` | `src/theme/tokens.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/theme/presets/antd.ts` | `src/theme/presets/antd.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/theme/presets/bootstrap.ts` | `src/theme/presets/bootstrap.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/theme/presets/chakra.ts` | `src/theme/presets/chakra.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/theme/presets/default.ts` | `src/theme/presets/default.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/theme/presets/index.ts` | `src/theme/presets/index.ts` | copy from React, byte-identical (no framework import; drift `same`) | ☑ done + tested |
| `src/theme/presets/material.ts` | `src/theme/presets/material.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |
| `src/theme/presets/shadcn.ts` | `src/theme/presets/shadcn.ts` | copy, byte-identical (drift `same`) | ☑ done + tested |

---

## 9. Tests (React `packages/datagrid/tests`, 56 files, 816 tests)

Every React test gets a Svelte twin with the same file name and test name. Copied unit tests run unchanged; component
tests swap `@testing-library/react` for `@testing-library/svelte` (same queries, same assertions).

| React file | Tests (static count) | Svelte target | How | Status |
| --- | --- | --- | --- | --- |
| `tests/unit/clipboard.test.ts` | 27 | `tests/unit/clipboard.test.ts` | copy, adapter import only | ☑ done + tested |
| `tests/unit/columnTree.test.ts` | 58 | `tests/unit/columnTree.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/columns.test.ts` | 21 | `tests/unit/columns.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/config.test.ts` | 35 | `tests/unit/config.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/describeFilter.test.ts` | 2 | `tests/unit/describeFilter.test.ts` | copy; swap `renderHook`/import for the Svelte helper | ☑ done + tested (2/2, copied; drift patch) |
| `tests/unit/dropSlots.test.ts` | 8 | `tests/unit/dropSlots.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/editOverlay.test.ts` | 3 | `tests/unit/editOverlay.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/editParse.test.ts` | 16 | `tests/unit/editParse.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/editingSurface.test.ts` | 2 | `tests/unit/editingSurface.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/export.test.ts` | 28 | `tests/unit/export.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/filterFns.test.ts` | 42 | `tests/unit/filterFns.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/groupInsertIndex.test.ts` | 6 | `tests/unit/groupInsertIndex.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/locale.test.ts` | 2 | `tests/unit/locale.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/misc.test.ts` | 35 | `tests/unit/misc.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/pastePlan.test.ts` | 4 | `tests/unit/pastePlan.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/planFill.test.ts` | 9 | `tests/unit/planFill.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/publicSurface.test.ts` | 3 | `tests/unit/publicSurface.test.ts` | copy; swap `renderHook`/import for the Svelte helper | ☑ done + tested (drift patch: `createDataGrid` and the TanStack renderers; the main-entry list has `DataGridThemeProvider`) |
| `tests/unit/publicTypes.test.ts` | 9 | `tests/unit/publicTypes.test.ts` | copy; swap `renderHook`/import for the Svelte helper | ☑ done + tested (drift patch) |
| `tests/unit/selection.test.ts` | 20 | `tests/unit/selection.test.ts` | copy; swap `renderHook`/import for the Svelte helper | ☑ done + tested (drift patch) |
| `tests/unit/selectionPerf.test.ts` | 1 | `tests/unit/selectionPerf.test.ts` | copy; swap `renderHook`/import for the Svelte helper | ☑ done + tested (drift patch) |
| `tests/unit/serverGroups.test.ts` | 7 | `tests/unit/serverGroups.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/treeData.test.ts` | 18 | `tests/unit/treeData.test.ts` | copy, byte-identical | ☑ done + tested |
| `tests/unit/useGridConfig.test.ts` | 31 | `tests/unit/useGridConfig.test.ts` | copy; swap `renderHook`/import for the Svelte helper | ☑ done + tested (drift patch) |
| `tests/unit/useInfiniteRows.test.ts` | 23 | `tests/unit/useInfiniteRows.test.ts` | copy; swap `renderHook`/import for the Svelte helper | ☑ done + tested (drift patch) |
| `tests/unit/views.test.ts` | 31 | `tests/unit/views.test.ts` | copy; swap `renderHook`/import for the Svelte helper | ☑ done + tested (drift patch) |
| `tests/components/ApiRenames.test.tsx` | 11 | `tests/components/ApiRenames.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (11/11) |
| `tests/components/CellEditing.test.tsx` | 25 | `tests/components/CellEditing.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (25/25) |
| `tests/components/CellMenu.test.tsx` | 11 | `tests/components/CellMenu.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done (11/11) |
| `tests/components/ClassNames.test.tsx` | 2 | `tests/components/ClassNames.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (2/2) |
| `tests/components/ColumnColors.test.tsx` | 5 | `tests/components/ColumnColors.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done (5/5) |
| `tests/components/ColumnRename.test.tsx` | 16 | `tests/components/ColumnRename.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done (16/16) |
| `tests/components/DataGrid.test.tsx` | 5 | `tests/components/DataGrid.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested |
| `tests/components/DataGridBehaviour.test.tsx` | 25 | `tests/components/DataGridBehaviour.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (25/25) |
| `tests/components/EditUndo.test.tsx` | 11 | `tests/components/EditUndo.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done (11/11) |
| `tests/components/EditingCore.test.tsx` | 19 | `tests/components/EditingCore.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested |
| `tests/components/EditingDataModes.test.tsx` | 6 | `tests/components/EditingDataModes.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done (6/6) |
| `tests/components/EditingReviewFixes.test.tsx` | 9 | `tests/components/EditingReviewFixes.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done (9/9) |
| `tests/components/ExternalControls.test.tsx` | 8 | `tests/components/ExternalControls.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (8/8) |
| `tests/components/FillHandle.test.tsx` | 25 | `tests/components/FillHandle.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (25/25) |
| `tests/components/FitColumns.test.tsx` | 7 | `tests/components/FitColumns.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (7/7) |
| `tests/components/HeadlessHistory.test.tsx` | 3 | `tests/components/HeadlessHistory.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (3/3) |
| `tests/components/InfiniteCursor.test.tsx` | 1 | `tests/components/InfiniteCursor.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (1/1, both cursor kinds) |
| `tests/components/MasterDetail.test.tsx` | 26 | `tests/components/MasterDetail.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done (26/26) |
| `tests/components/NumberDateFilters.test.tsx` | 3 | `tests/components/NumberDateFilters.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (3/3) |
| `tests/components/Pagination.test.tsx` | 25 | `tests/components/Pagination.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (25/25) |
| `tests/components/PasteClear.test.tsx` | 8 | `tests/components/PasteClear.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done (8/8) |
| `tests/components/PinnedRows.test.tsx` | 7 | `tests/components/PinnedRows.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (7/7) |
| `tests/components/ReactQueryAdapter.test.tsx` | 1 | `tests/components/ReactQueryAdapter.test.ts` | twin on `@tanstack/svelte-query` (keeps React's file name, as Vue did) | ☑ done + tested |
| `tests/components/RowDrag.test.tsx` | 22 | `tests/components/RowDrag.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (22/22) |
| `tests/components/RowEditing.test.tsx` | 11 | `tests/components/RowEditing.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done (11/11) |
| `tests/components/RowGrouping.test.tsx` | 26 | `tests/components/RowGrouping.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done (26/26) |
| `tests/components/ServerGrouping.test.tsx` | 36 | `tests/components/ServerGrouping.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done (36/36) |
| `tests/components/SidebarTabs.test.tsx` | 18 | `tests/components/SidebarTabs.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (18/18) |
| `tests/components/FilterDraft.test.tsx` | 15 | `tests/components/FilterDraft.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (15/15) |
| `tests/components/FilterConditions.test.tsx` | 21 | `tests/components/FilterConditions.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (21/21) |
| `tests/components/ToolbarControls.test.tsx` | 5 | `tests/components/ToolbarControls.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (5/5) |
| `tests/components/TreeData.test.tsx` | 9 | `tests/components/TreeData.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done (9/9) |
| `tests/components/ViewsPanel.test.tsx` | 8 | `tests/components/ViewsPanel.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done (8/8) |
| `tests/ssr/ssr.test.tsx` | 5 | `tests/ssr/ssr.test.ts` | twin: `@testing-library/svelte`, same names and assertions | ☑ done + tested (5/5; Phase 1 spike tests moved to `tests/ssr/rendering.test.ts`) |
| `tests/fixtures.ts` | — | `tests/fixtures.ts` | copy, byte-identical | ☑ done + tested |
| `tests/setup.ts` | — | `tests/setup.ts` | copy, byte-identical | ☑ done + tested |

**Svelte-only tests planned:** callback props get React's exact arguments; every snippet and its arguments; `bind:this`
exposes every `DataGridRef` member; `bind:config` (Q1; done: `BindConfig.test.ts`, `ssr/bindConfig.test.ts`); `createDataGrid` with a getter and with a plain
object; theme context through `DataGridThemeProvider`; listener and attachment cleanup on unmount; two grids and a nested grid
don't answer each other's keys; hydration has no mismatch (server HTML vs the hydrated DOM in Chromium, D21); `contracts/` tests
that pin `@tanstack/svelte-hotkeys`, `svelte-pacer`, `svelte-virtual` and `@dnd-kit/svelte` behaviour (as Vue's do).

**Svelte-only tests so far** (cover what React leaves to e2e or the docs): `ColumnDrag.test.ts`, `Menus.test.ts`, `Export.test.ts`, `ExportTracking.svelte.test.ts`, `MenuCallbacks.svelte.test.ts`, `Sidebar.test.ts`, `Virtualization.test.ts`,
`CellErrorBoundary.test.ts` (group 1); `SortIndicator.test.ts`, `Resizing.test.ts`, `Pinning.test.ts` (group 2);
`Filters.test.ts`, `Toolbar.test.ts` (group 3); `Selection.test.ts` (group 4); `ShortcutsDialog.test.ts`, `Hotkeys.test.ts`, `Accessibility.test.ts` (group 16);
`ThemeProvider.test.ts`, `Theming.test.ts`, `ssr/theming.test.ts`, `unit/stylesheet.test.ts` (group 15);
`tests/types/DataGridRefExports.test.ts` (the `bind:this` exports match `DataGridRef`).

---

## 10. E2E specs (React `e2e/`, 26 specs, 103 tests)

Run against the Svelte docs site in `mcr.microsoft.com/playwright:v1.65.2-noble`. Visual baselines are recorded fresh.

| React spec | Tests (static count) | Svelte target | Status |
| --- | --- | --- | --- |
| `e2e/a11y.spec.ts` | 2 | `e2e/a11y.spec.ts` | ☑ done + tested (React's 17 pages and the editor/error scan, same slugs, every axe rule; plus Svelte-only `e2e/keyboard.spec.ts` 3) |
| `e2e/brand.spec.ts` | 7 | `e2e/brand.spec.ts` | ☑ done + tested (React's 7; the no-flash test blocks SvelteKit's `/_app/**/*.js` for React's `/assets/*.js`, dark mode is asserted as `data-theme` on `<html>` (the site's marker, D44) where React's has the class `dark`, and the footer URLs are this repo's. Found the 16×16 favicon link missing from `app.html`) |
| `e2e/cell-menu.spec.ts` | 2 | `e2e/cell-menu.spec.ts` | ☑ done + tested (React's 2, unchanged) |
| `e2e/column-colors.spec.ts` | 2 | `e2e/column-colors.spec.ts` | ☑ done + tested (React's 2, unchanged) |
| `e2e/column-renaming.spec.ts` | 3 | `e2e/column-renaming.spec.ts` | ☑ done + tested (React's 3, unchanged) |
| `e2e/editing.spec.ts` | 5 | `e2e/editing.spec.ts` | ☑ done + tested (React's 5, unchanged) |
| `e2e/external-controls.spec.ts` | 3 | `e2e/external-controls.spec.ts` | ☑ done + tested (React's 3, unchanged) |
| `e2e/fill-handle.spec.ts` | 2 | `e2e/fill-handle.spec.ts` | ☑ done + tested (React's 2, unchanged) |
| `e2e/fit-columns.spec.ts` | 1 | `e2e/fit-columns.spec.ts` | ☑ done + tested (React's 1, unchanged) |
| `e2e/fit-scrollbars.spec.ts` | 3 | `e2e/fit-scrollbars.spec.ts` | ☑ done + tested (React's 3, unchanged; scrollbars shown, 150% scale emulated) |
| `e2e/frameworks.spec.ts` | 4 | `e2e/frameworks.spec.ts` | ☑ done + tested (React's 4 seen from the Svelte site: the button is Svelte's, React joins Vue and Angular as the other sites, the overview has four cards ('One grid, four frameworks'), and the last test is 'getting started points React, Vue and Angular users to their docs' (Vue's rename, with React added). Found the header's framework switcher missing: `src/lib/site/FrameworkSwitcher.svelte` ported) |
| `e2e/grid-size.spec.ts` | 1 | `e2e/grid-size.spec.ts` | ☑ done + tested (React's 1, unchanged) |
| `e2e/grid.spec.ts` | 17 | `e2e/grid.spec.ts` | ☑ done + tested (React's 17, unchanged (its RTL test came with group 15); plus Svelte-only RTL in a real browser 4 and 'column drag announcements' 1) |
| `e2e/grouping.spec.ts` | 7 | `e2e/grouping.spec.ts` | ☑ done + tested (React's 7, unchanged; plus Svelte-only 'group chip announcements' 2 (PickedUp, Moved, Dropped by keyboard; Outside and Removed by pointer)) |
| `e2e/header.spec.ts` | 2 | `e2e/header.spec.ts` | ☑ done + tested (React's 2; the mock answers 1234 for `@gridwise/svelte`, which has no former name for React's 1034 + 200 sum, and the URLs are this repo's; assertions unchanged. Found the header without counts: `RepoLinks` now fetches them, as React's) |
| `e2e/install.spec.ts` | 2 | `e2e/install.spec.ts` | ☑ done + tested (React's 2, `PKG` is `@gridwise/svelte`) |
| `e2e/landing.spec.ts` | 10 | `e2e/landing.spec.ts` | ☑ done + tested (React's 10 (14 with the scheme and width loops); the headline says Svelte; the comparison's AG Grid Community column is checked as in React, the dropped MUI X column (D44) is never asserted by React) |
| `e2e/master-detail.spec.ts` | 5 | `e2e/master-detail.spec.ts` | ☑ done + tested (React's 5, unchanged) |
| `e2e/overview.spec.ts` | 5 | `e2e/overview.spec.ts` | ☑ done + tested (React's 5 (9 with the tab loop), unchanged) |
| `e2e/pagination.spec.ts` | 3 | `e2e/pagination.spec.ts` | ☑ done + tested (React's 3, unchanged) |
| `e2e/pinned-rows.spec.ts` | 3 | `e2e/pinned-rows.spec.ts` | ☑ done + tested (React's 3, unchanged) |
| `e2e/row-drag.spec.ts` | 4 | `e2e/row-drag.spec.ts` | ☑ done + tested (React's 4, unchanged) |
| `e2e/seo.spec.ts` | 6 | `e2e/seo.spec.ts` | ☑ done + tested (React's 6 with this site's names and URLs; the `<link>`/`<meta>` strings end `"/>`, as Svelte's server renderer writes them, where React's template has `" />`. Found and fixed: titles now React's format (`<Title> — GridWise Svelte Data Grid`, home `GridWise — the fast, flexible Svelte data grid`), descriptions from each page's prose (`scripts/describe-page.ts`), React's Open Graph and Twitter tags, a noindex tag in the built `404.html`, and the `.html` URL cleanup before SvelteKit starts (`app.html`)); plus 2 Svelte-only (Phase 8): the cleanup keeps the query and hash, at the root and under the `/svelte-gridwise` base path of the public build |
| `e2e/sidebar-strip.spec.ts` | 2 | `e2e/sidebar-strip.spec.ts` | ☑ done + tested (React's 2, unchanged) |
| `e2e/tree.spec.ts` | 3 | `e2e/tree.spec.ts` | ☑ done + tested (React's 3, unchanged) |
| `e2e/views.spec.ts` | 1 | `e2e/views.spec.ts` | ☑ done + tested (React's 1 (light and dark), unchanged) |
| `e2e/visual.spec.ts` | 1 | `e2e/visual.spec.ts` | ☑ done + tested (React's, unchanged: 6 presets × light/dark, baselines recorded in the Docker image and checked by eye against React's; shadcn dark shows a light grid with dark checkboxes in both, since that preset reads the host app's shadcn variables) |
| `e2e/helpers.ts` | — | `e2e/helpers.ts` | ☑ done (React's six helpers, unchanged; plus Svelte-only `mockRepoStats`, which keeps the header's npm/GitHub requests offline in the specs that fail on console errors, and `recordAnnouncements`/`announcements`, which read every text dnd-kit's live regions showed) |

---

## 11. Docs pages (47 pages)

Same slugs, titles, navigation order, headings and depth. Targets are SvelteKit routes (D3); structure, statuses and
tests in D44. Ticked = the page exists, its status in `apps/docs/src/featureStatus.ts` is `ready`, and
`e2e/site.spec.ts` loads it from the public build under `/svelte-gridwise` (200, no console or page errors, every
internal link resolves, axe in light and dark; the first ten again at 390px). `apps/docs/tests/nav.test.ts` pins the
47 slugs, titles, sections and order. Unfinished parts of ready pages sit in `<Soon>` callouts (the
`featureStatus` test scans every ready page for unfinished names outside one).

| Slug | Title | React file | Svelte target | Examples | PropsTables | Status |
| --- | --- | --- | --- | --- | --- | --- |
| `/changelog` | Changelog | `apps/docs/src/pages/changelog.mdx` | `apps/docs/src/routes/changelog/+page.svx` | — | — | ☑ done + tested |
| `/contributing` | Contributing & Support | `apps/docs/src/pages/contributing.mdx` | `apps/docs/src/routes/contributing/+page.svx` | — | — | ☑ done + tested |
| `/getting-started` | Getting Started | `apps/docs/src/pages/getting-started.mdx` | `apps/docs/src/routes/getting-started/+page.svx` | BasicGrid, GridSize | — | ☑ done + tested |
| `/headless` | Headless | `apps/docs/src/pages/headless.mdx` | `apps/docs/src/routes/headless/+page.svx` | Headless | 2 | ☑ done + tested |
| `/hotkeys` | Hotkeys | `apps/docs/src/pages/hotkeys.mdx` | `apps/docs/src/routes/hotkeys/+page.svx` | Hotkeys | 1 | ☑ done + tested (ready since Step C group 16; `site-shell.spec` pins it indexable with a live grid and in the sitemap; the table adds React's missing Alt+Enter row, D44) |
| `/` | Overview | `apps/docs/src/pages/index.mdx` | `apps/docs/src/routes/+page.svelte` (+ `src/components/{landing,overview}/`) | — | — | ☑ done + tested |
| `/performance` | Performance | `apps/docs/src/pages/performance.mdx` | `apps/docs/src/routes/performance/+page.svx` | PerfBench | — | ☑ done + tested |
| `/playground` | Playground | `apps/docs/src/pages/playground.mdx` | `apps/docs/src/routes/playground/+page.svx` | Playground | — | ☑ done + tested |
| `/recipes` | Recipes | `apps/docs/src/pages/recipes.mdx` | `apps/docs/src/routes/recipes/+page.svx` | UrlState | — | ☑ done + tested |
| `/theming` | Theming | `apps/docs/src/pages/theming.mdx` | `apps/docs/src/routes/theming/+page.svx` | CustomTheme, Theming | 1 | ☑ done + tested ("For the whole app" documents `DataGridThemeProvider` as React's does, no `<Soon>` since group 15: `featureStatus.test`; every example on the site runs in it) |
| `/versioning` | Versioning & Upgrading | `apps/docs/src/pages/versioning.mdx` | `apps/docs/src/routes/versioning/+page.svx` | — | — | ☑ done + tested |
| `/advanced/cell-editing` | Cell Editing | `apps/docs/src/pages/advanced/cell-editing.mdx` | `apps/docs/src/routes/advanced/cell-editing/+page.svx` | CellEditing, CustomEditor, RowEditing, SpreadsheetEditing | 2 | ☑ done + tested |
| `/advanced/fill-handle` | Fill Handle | `apps/docs/src/pages/advanced/fill-handle.mdx` | `apps/docs/src/routes/advanced/fill-handle/+page.svx` | FillHandle | — | ☑ done + tested |
| `/advanced/master-detail` | Master-Detail | `apps/docs/src/pages/advanced/master-detail.mdx` | `apps/docs/src/routes/advanced/master-detail/+page.svx` | MasterDetail, MasterDetailForm, MasterDetailSingle | — | ☑ done + tested |
| `/advanced/row-grouping` | Row Grouping & Aggregation | `apps/docs/src/pages/advanced/row-grouping.mdx` | `apps/docs/src/routes/advanced/row-grouping/+page.svx` | GroupPanelSizes, RowGroupingGrid, ServerGroupingGrid | — | ☑ done + tested |
| `/api/column-def` | ColumnDef & meta | `apps/docs/src/pages/api/column-def.mdx` | `apps/docs/src/routes/api/column-def/+page.svx` | — | 1 | ☑ done + tested |
| `/api/config` | GridConfig schema | `apps/docs/src/pages/api/config.mdx` | `apps/docs/src/routes/api/config/+page.svx` | ControlledConfig | 1 | ☑ done + tested |
| `/api/events` | Events | `apps/docs/src/pages/api/events.mdx` | `apps/docs/src/routes/api/events/+page.svx` | — | 2 | ☑ done + tested |
| `/api/props` | Props | `apps/docs/src/pages/api/props.mdx` | `apps/docs/src/routes/api/props/+page.svx` | — | 1 | ☑ done + tested |
| `/api/ref` | Ref methods | `apps/docs/src/pages/api/ref.mdx` | `apps/docs/src/routes/api/ref/+page.svx` | Export | 1 | ☑ done + tested |
| `/api/storage` | Storage adapter | `apps/docs/src/pages/api/storage.mdx` | `apps/docs/src/routes/api/storage/+page.svx` | ApiStorage | 1 | ☑ done + tested |
| `/features/alignment` | Alignment | `apps/docs/src/pages/features/alignment.mdx` | `apps/docs/src/routes/features/alignment/+page.svx` | Alignment | — | ☑ done + tested |
| `/features/column-renaming` | Column Renaming | `apps/docs/src/pages/features/column-renaming.mdx` | `apps/docs/src/routes/features/column-renaming/+page.svx` | ColumnRenaming | — | ☑ done + tested |
| `/features/cell-range` | Cell Range & Clipboard | `apps/docs/src/pages/features/cell-range.mdx` | `apps/docs/src/routes/features/cell-range/+page.svx` | CellRange | — | ☑ done + tested |
| `/features/column-colors` | Column Colors | `apps/docs/src/pages/features/column-colors.mdx` | `apps/docs/src/routes/features/column-colors/+page.svx` | ColumnColors | — | ☑ done + tested |
| `/features/drag-and-drop` | Drag & Drop | `apps/docs/src/pages/features/drag-and-drop.mdx` | `apps/docs/src/routes/features/drag-and-drop/+page.svx` | DragAndDrop | — | ☑ done + tested |
| `/features/error-handling` | Error Handling | `apps/docs/src/pages/features/error-handling.mdx` | `apps/docs/src/routes/features/error-handling/+page.svx` | EmptyLoading, ErrorHandling | — | ☑ done + tested |
| `/features/export` | Export | `apps/docs/src/pages/features/export.mdx` | `apps/docs/src/routes/features/export/+page.svx` | Export, ExportAll | 1 | ☑ done + tested |
| `/features/external-controls` | External Controls | `apps/docs/src/pages/features/external-controls.mdx` | `apps/docs/src/routes/features/external-controls/+page.svx` | ExternalControls | — | ☑ done + tested |
| `/features/filtering` | Filtering | `apps/docs/src/pages/features/filtering.mdx` | `apps/docs/src/routes/features/filtering/+page.svx` | Filtering, ServerFilters | 1 | ☑ done + tested |
| `/features/grouped-columns` | Grouped Columns | `apps/docs/src/pages/features/grouped-columns.mdx` | `apps/docs/src/routes/features/grouped-columns/+page.svx` | GroupedColumns | — | ☑ done + tested |
| `/features/header-menu` | Header Menu | `apps/docs/src/pages/features/header-menu.mdx` | `apps/docs/src/routes/features/header-menu/+page.svx` | CellMenu, HeaderMenu | 2 | ☑ done + tested |
| `/features/i18n-rtl` | i18n & RTL | `apps/docs/src/pages/features/i18n-rtl.mdx` | `apps/docs/src/routes/features/i18n-rtl/+page.svx` | I18nRtl | 1 | ☑ done + tested (every claim checked against group 15's tests: locale merge and `code` in `I18n.test.ts`, mirrored layout, start-pinned side and swapped arrows in `Rtl.test.ts` and `e2e/grid.spec.ts`) |
| `/features/infinite-scroll` | Infinite Scroll | `apps/docs/src/pages/features/infinite-scroll.mdx` | `apps/docs/src/routes/features/infinite-scroll/+page.svx` | InfiniteSvelteQuery, InfiniteScroll | 3 | ☑ done + tested |
| `/features/pagination` | Pagination | `apps/docs/src/pages/features/pagination.mdx` | `apps/docs/src/routes/features/pagination/+page.svx` | Pagination, ServerPagination | 2 | ☑ done + tested |
| `/features/persistence` | Config Persistence | `apps/docs/src/pages/features/persistence.mdx` | `apps/docs/src/routes/features/persistence/+page.svx` | Persistence | — | ☑ done + tested |
| `/features/pinned-rows` | Pinned Rows | `apps/docs/src/pages/features/pinned-rows.mdx` | `apps/docs/src/routes/features/pinned-rows/+page.svx` | PinnedRows | — | ☑ done + tested |
| `/features/pinning` | Pinning | `apps/docs/src/pages/features/pinning.mdx` | `apps/docs/src/routes/features/pinning/+page.svx` | Pinning | — | ☑ done + tested |
| `/features/resizing` | Resizing | `apps/docs/src/pages/features/resizing.mdx` | `apps/docs/src/routes/features/resizing/+page.svx` | FitColumns, Resizing | — | ☑ done + tested |
| `/features/row-drag` | Row Drag | `apps/docs/src/pages/features/row-drag.mdx` | `apps/docs/src/routes/features/row-drag/+page.svx` | RowDrag, TreeRowDrag | — | ☑ done + tested |
| `/features/row-selection` | Row Selection | `apps/docs/src/pages/features/row-selection.mdx` | `apps/docs/src/routes/features/row-selection/+page.svx` | RowSelection, SelectAcrossPages | — | ☑ done + tested |
| `/features/saved-views` | Saved Views | `apps/docs/src/pages/features/saved-views.mdx` | `apps/docs/src/routes/features/saved-views/+page.svx` | SavedViews | 1 | ☑ done + tested |
| `/features/sidebar` | Columns Sidebar | `apps/docs/src/pages/features/sidebar.mdx` | `apps/docs/src/routes/features/sidebar/+page.svx` | Sidebar | 1 | ☑ done + tested |
| `/features/sorting` | Sorting | `apps/docs/src/pages/features/sorting.mdx` | `apps/docs/src/routes/features/sorting/+page.svx` | MultiSort | — | ☑ done + tested |
| `/features/toolbar` | Toolbar | `apps/docs/src/pages/features/toolbar.mdx` | `apps/docs/src/routes/features/toolbar/+page.svx` | ToolbarControls | 1 | ☑ done + tested |
| `/features/tree-data` | Tree Data | `apps/docs/src/pages/features/tree-data.mdx` | `apps/docs/src/routes/features/tree-data/+page.svx` | TreeData, TreeDataOrgChart | — | ☑ done + tested |
| `/features/virtualization` | Virtualization | `apps/docs/src/pages/features/virtualization.mdx` | `apps/docs/src/routes/features/virtualization/+page.svx` | Virtualization | — | ☑ done + tested |

Notes on ready pages:

- Parts that aren't finished sit in `<Soon>` callouts (most link React's page); none is left: Config Persistence's
  `bind:config` callout became its "Two-way binding" section with the `BindConfig` example (Q1), and Theming's "For
  the whole app" left its callout when `DataGridThemeProvider` landed (Step C group 15). The props and
  ref tables badge unfinished members `Soon` (none since the shortcuts dialog landed). No page is soon since Hotkeys
  landed (Step C group 16).
- Deliberate differences, each in D44: the overview's comparison table has no MUI X column (a React-only grid); the
  Svelte Query example is `InfiniteSvelteQuery`; the Getting Started "Next.js and SSR" section is "SvelteKit and SSR";
  React's package-history paragraphs (renames, "removed in 1.0") and its "Advanced · Phase 2" heading badges are
  left out; Versioning and Contributing describe this package and this repo; the Phase 1 spike pages
  (`/spikes/*`) are built only with `VITE_DOCS_SPIKES=1`.

---

## 12. Examples (62 examples + 1 Svelte-only example + 3 support files)

Each example is a real `.svelte` component running against the local package; the docs show that file's source.
Ticked = the file exists, `apps/docs/tests/examples.test.ts` finds it shown on a page (an `<Example name>`, an
`<Example files>` entry, a feature-tour tab or a direct import) and finds no page naming a missing example, and
`e2e/site.spec.ts` loads every page it is on without console errors and with axe passing in light and dark. The
support files `columns.ts`, `mockApi.ts` and `toolbar.ts` are byte-identical copies, checked by `pnpm check:drift`
(`docs` section of `scripts/core-drift.json`). As in React, every example runs inside `ExampleFrame`'s
`DataGridThemeProvider` and reads none of the site's settings itself (`examples.test`; since Step C group 15 they no
longer pass `colorMode` themselves); `Theming.svelte` passes its own picker's mode, as React's does.

| React example | Svelte target (`apps/docs/src/examples/`) | Used on | Status |
| --- | --- | --- | --- |
| `Alignment.tsx` | `Alignment.svelte` | `/features/alignment` | ☑ done + tested |
| `ApiStorage.tsx` | `ApiStorage.svelte` | `/api/storage` | ☑ done + tested |
| `BasicGrid.tsx` | `BasicGrid.svelte` | `/getting-started` | ☑ done + tested |
| `CellEditing.tsx` | `CellEditing.svelte` | `/advanced/cell-editing` | ☑ done + tested |
| `CellMenu.tsx` | `CellMenu.svelte` | `/features/header-menu` | ☑ done + tested |
| `CellRange.tsx` | `CellRange.svelte` | `/features/cell-range` | ☑ done + tested |
| `ColumnColors.tsx` | `ColumnColors.svelte` | `/features/column-colors` | ☑ done + tested |
| `ColumnRenaming.tsx` | `ColumnRenaming.svelte` | `/features/column-renaming` | ☑ done + tested |
| `ControlledConfig.tsx` | `ControlledConfig.svelte` | `/api/config` | ☑ done + tested |
| `CustomEditor.tsx` | `CustomEditor.svelte` | `/advanced/cell-editing` | ☑ done + tested |
| `CustomTheme.tsx` | `CustomTheme.svelte` | `/theming` | ☑ done + tested |
| `DragAndDrop.tsx` | `DragAndDrop.svelte` | `/features/drag-and-drop` | ☑ done + tested |
| `EmptyLoading.tsx` | `EmptyLoading.svelte` | `/features/error-handling` | ☑ done + tested |
| `ErrorHandling.tsx` | `ErrorHandling.svelte` | `/features/error-handling` | ☑ done + tested |
| `Export.tsx` | `Export.svelte` | `/api/ref`, `/features/export` | ☑ done + tested |
| `ExportAll.tsx` | `ExportAll.svelte` | `/features/export` | ☑ done + tested |
| `ExternalControls.tsx` | `ExternalControls.svelte` | `/features/external-controls` | ☑ done + tested |
| `FillHandle.tsx` | `FillHandle.svelte` | `/advanced/fill-handle` | ☑ done + tested |
| `Filtering.tsx` | `Filtering.svelte` | `/features/filtering` | ☑ done + tested |
| `FitColumns.tsx` | `FitColumns.svelte` | `/features/resizing` | ☑ done + tested |
| `GridSize.tsx` | `GridSize.svelte` | `/getting-started` | ☑ done + tested |
| `GroupPanelSizes.tsx` | `GroupPanelSizes.svelte` | `/advanced/row-grouping` | ☑ done + tested |
| `GroupedColumns.tsx` | `GroupedColumns.svelte` | `/features/grouped-columns` | ☑ done + tested |
| `HeaderMenu.tsx` | `HeaderMenu.svelte` | `/features/header-menu` | ☑ done + tested |
| `Headless.tsx` | `Headless.svelte` | `/headless` | ☑ done + tested |
| `Hotkeys.tsx` | `Hotkeys.svelte` | `/hotkeys` | ☑ done + tested |
| `I18nRtl.tsx` | `I18nRtl.svelte` | `/features/i18n-rtl` | ☑ done + tested |
| `InfiniteReactQuery.tsx` | `InfiniteSvelteQuery.svelte` | `/features/infinite-scroll` | ☑ done + tested (renamed for Svelte Query, as Vue's `InfiniteVueQuery` and D1; D44) |
| `InfiniteScroll.tsx` | `InfiniteScroll.svelte` | `/features/infinite-scroll` | ☑ done + tested |
| `KitchenSink.tsx` | `KitchenSink.svelte` | imported by other files | ☑ done + tested |
| `KitchenSinkServer.tsx` | `KitchenSinkServer.svelte` | imported by other files | ☑ done + tested |
| `MasterDetail.tsx` | `MasterDetail.svelte` | `/advanced/master-detail` | ☑ done + tested |
| `MasterDetailForm.tsx` | `MasterDetailForm.svelte` | `/advanced/master-detail` | ☑ done + tested |
| `MasterDetailSingle.tsx` | `MasterDetailSingle.svelte` | `/advanced/master-detail` | ☑ done + tested |
| `MultiSort.tsx` | `MultiSort.svelte` | `/features/sorting` | ☑ done + tested |
| `Pagination.tsx` | `Pagination.svelte` | `/features/pagination` | ☑ done + tested |
| `PerfBench.tsx` | `PerfBench.svelte` | `/performance` | ☑ done + tested |
| `Persistence.tsx` | `Persistence.svelte` | `/features/persistence` | ☑ done + tested |
| `PinnedRows.tsx` | `PinnedRows.svelte` | `/features/pinned-rows` | ☑ done + tested |
| `Pinning.tsx` | `Pinning.svelte` | `/features/pinning` | ☑ done + tested |
| `Playground.tsx` | `Playground.svelte` | `/playground` | ☑ done + tested |
| `QuickStart.tsx` | `QuickStart.svelte` | imported by other files | ☑ done + tested |
| `Resizing.tsx` | `Resizing.svelte` | `/features/resizing` | ☑ done + tested |
| `RowDrag.tsx` | `RowDrag.svelte` | `/features/row-drag` | ☑ done + tested |
| `RowEditing.tsx` | `RowEditing.svelte` | `/advanced/cell-editing` | ☑ done + tested |
| `RowGroupingGrid.tsx` | `RowGroupingGrid.svelte` | `/advanced/row-grouping` | ☑ done + tested |
| `RowSelection.tsx` | `RowSelection.svelte` | `/features/row-selection` | ☑ done + tested |
| `SavedViews.tsx` | `SavedViews.svelte` | `/features/saved-views` | ☑ done + tested |
| `SelectAcrossPages.tsx` | `SelectAcrossPages.svelte` | `/features/row-selection` | ☑ done + tested |
| `ServerFilters.tsx` | `ServerFilters.svelte` | `/features/filtering` | ☑ done + tested |
| `ServerGroupingGrid.tsx` | `ServerGroupingGrid.svelte` | `/advanced/row-grouping` | ☑ done + tested |
| `ServerPagination.tsx` | `ServerPagination.svelte` | `/features/pagination` | ☑ done + tested |
| `Sidebar.tsx` | `Sidebar.svelte` | `/features/sidebar` | ☑ done + tested |
| `SpreadsheetEditing.tsx` | `SpreadsheetEditing.svelte` | `/advanced/cell-editing` | ☑ done + tested |
| `Theming.tsx` | `Theming.svelte` | `/theming` | ☑ done + tested |
| `ToolbarControls.tsx` | `ToolbarControls.svelte` | `/features/toolbar` | ☑ done + tested |
| `TourCustom.tsx` | `TourCustom.svelte` | imported by other files | ☑ done + tested |
| `TourTree.tsx` | `TourTree.svelte` | imported by other files | ☑ done + tested |
| `TreeData.tsx` | `TreeData.svelte` | `/features/tree-data` | ☑ done + tested |
| `TreeDataOrgChart.tsx` | `TreeDataOrgChart.svelte` | `/features/tree-data` | ☑ done + tested |
| `TreeRowDrag.tsx` | `TreeRowDrag.svelte` | `/features/row-drag` | ☑ done + tested |
| `UrlState.tsx` | `UrlState.svelte` | `/recipes` | ☑ done + tested |
| `Virtualization.tsx` | `Virtualization.svelte` | `/features/virtualization` | ☑ done + tested |
| — (inside `CustomEditor.tsx`) | `RatingEditor.svelte` (Svelte-only file, shown in its example's Code tab through `files`, D44) | `/advanced/cell-editing` | ☑ done + tested |
| — (inside `MasterDetail.tsx`) | `CustomerDetail.svelte` (Svelte-only file, as above) | `/advanced/master-detail` | ☑ done + tested |
| — (inside `MasterDetailForm.tsx`) | `EditPanel.svelte` (Svelte-only file, as above) | `/advanced/master-detail` | ☑ done + tested |
| — (Svelte-only, Q1) | `BindConfig.svelte` (`bind:config` with your own controls writing the bound value) | `/features/persistence` | ☑ done + tested |
| `columns.ts` | `columns.ts` | imported by other files | ☑ done + tested |
| `mockApi.ts` | `mockApi.ts` | imported by other files | ☑ done + tested |
| `toolbar.ts` | `toolbar.ts` | imported by other files | ☑ done + tested |

---

## 13. Docs site shell, scripts and brand

Targets are under `apps/docs/`. Ticked = the file exists and a test covers it: `e2e/site.spec.ts` (every page of the
public build under `/svelte-gridwise`, light and dark, 1400px and 390px), `e2e/site-shell.spec.ts` (coming-soon
pages, sitemap, Soon badge, theme toggle, example settings, skip link, mobile menu, spike pages 404 in the public
build),
`e2e/spikes/docs-shell.spec.ts` (`/<slug>` with a 200, an example with its own source, sidebar navigation, noindex
404) and the docs' Vitest suite (`apps/docs/tests/`). Svelte keeps shared site pieces in `src/lib/` (imported as
`#lib/…`); the home page's sections keep React's `src/components/{landing,overview}/` paths so `market.ts` and
`overview.css` are drift-checked copies (D44).

| React file | Svelte target (`apps/docs/`) | Status |
| --- | --- | --- |
| `apps/docs/src/components/CodeBlock.tsx` | `src/lib/CodeBlock.svelte` (+ `src/lib/highlight.ts`, `src/lib/mdsvex/Pre.svelte`) | ☑ done + tested |
| `apps/docs/src/components/DocLayout.tsx` | `src/routes/+layout.svelte` + `src/lib/{SideNav,Toc,Drawer}.svelte` + `src/lib/mdsvex/Page.svelte` | ☑ done + tested |
| `apps/docs/src/components/DocsSettings.tsx` | `src/lib/theme.svelte.ts` (colour preference and mode), `src/lib/exampleSettings.svelte.ts` (grid theme preset, stored as `docs:theme`, and direction), `src/lib/ExampleFrame.svelte` (React's `ExampleFrame`: `DataGridThemeProvider` + `dir` wrapper; `Example.svelte` puts every example in it), `src/lib/gridTheme.ts` (`gridThemeFor`) | ☑ done + tested (`site.spec` dark pass and stored-preset hiding, `site-shell` theme toggle and example settings, `examples.test` (no example reads the settings itself), `hydration.spec` (a grid in the frame hydrates to the server HTML); the stored preset is read after mount and app.html hides the prerendered examples until then, D44) |
| `apps/docs/src/components/Example.tsx` | `src/lib/Example.svelte` (Preview/Code tabs, `files` for an example's own components, D44) | ☑ done + tested |
| `apps/docs/src/components/InstallTabs.tsx` | `src/lib/InstallTabs.svelte` | ☑ done + tested |
| `apps/docs/src/components/LiveExample.tsx` | `src/lib/Example.svelte` (one component for both) | ☑ done + tested |
| `apps/docs/src/components/OtherFrameworks.tsx` | written into `src/routes/getting-started/+page.svx` from `src/lib/frameworks.ts` | ☑ done + tested |
| `apps/docs/src/components/PropsTable.tsx` | `src/lib/PropsTable.svelte` (+ `src/lib/api.ts`, Soon badges from `src/lib/apiSoon.ts`) | ☑ done + tested |
| `apps/docs/src/components/RepoLinks.tsx` | `src/lib/site/RepoLinks.svelte` + `repoStats.svelte.ts` (live counts read on mount, no former package name; a fetch where both counts fail is retried on the next load, as React's) | ☑ done + tested (`e2e/header.spec.ts`) |
| `apps/docs/src/components/mdxComponents.tsx` | `src/lib/mdsvex/` (`components.ts`, `Page.svelte`, `Pre.svelte`, `Table.svelte`, `Changelog.svelte`, `Nothing.svelte`) | ☑ done + tested |
| `apps/docs/src/components/landing/Bento.tsx` | `src/components/landing/Bento.svelte` (+ `BentoCard.svelte`) | ☑ done + tested |
| `apps/docs/src/components/landing/CodeToResult.tsx` | `src/components/landing/CodeToResult.svelte` | ☑ done + tested |
| `apps/docs/src/components/landing/Community.tsx` | `src/components/landing/Community.svelte` | ☑ done + tested |
| `apps/docs/src/components/landing/Comparison.tsx` | `src/components/landing/Comparison.svelte` (MUI X column dropped, D44) | ☑ done + tested |
| `apps/docs/src/components/landing/Frameworks.tsx` | `src/components/landing/Frameworks.svelte` | ☑ done + tested |
| `apps/docs/src/components/landing/Hero.tsx` | `src/components/landing/Hero.svelte` | ☑ done + tested |
| `apps/docs/src/components/landing/LazyMount.tsx` | `src/components/landing/LazyMount.svelte` | ☑ done + tested |
| `apps/docs/src/components/landing/MiniDemos.tsx` | `src/components/landing/MiniDemos.svelte` | ☑ done + tested |
| `apps/docs/src/components/landing/PerfShowcase.tsx` | `src/components/landing/PerfShowcase.svelte` | ☑ done + tested |
| `apps/docs/src/components/landing/Reveal.tsx` | `src/components/landing/Reveal.svelte` (fades only after a client navigation, as React's `.gw-prerendered` rule) | ☑ done + tested |
| `apps/docs/src/components/landing/Sponsors.tsx` | `src/components/landing/Sponsors.svelte` (tiers inline) | ☑ done + tested |
| `apps/docs/src/components/overview/FeatureTour.tsx` | `src/components/overview/FeatureTour.svelte` | ☑ done + tested |
| `apps/docs/src/components/overview/LiveMarket.tsx` | `src/components/overview/LiveMarket.svelte` (+ `Flash.svelte`) | ☑ done + tested |
| `apps/docs/src/components/overview/Overview.tsx` | `src/components/overview/Overview.svelte` | ☑ done + tested |
| `apps/docs/src/components/overview/StyledShowcase.tsx` | `src/components/overview/StyledShowcase.svelte` | ☑ done + tested |
| `apps/docs/src/components/overview/market.ts` | `src/components/overview/market.ts` (drift-checked `patch`: one oxlint comment) | ☑ done + tested |
| `apps/docs/src/components/overview/overview.css` | `src/components/overview/overview.css` (drift-checked, `.dark ` → `[data-theme='dark'] `) | ☑ done + tested |
| `apps/docs/src/components/site/BrandLogo.tsx` | `src/lib/site/BrandLogo.svelte` | ☑ done + tested |
| `apps/docs/src/components/site/ExampleSettings.tsx` | `src/lib/site/ExampleSettings.svelte` (in `SiteHeader.svelte` from 2xl and in `Drawer.svelte` with its label, as React) | ☑ done + tested (`site-shell.spec`: every example takes the picked theme, RTL mirrors them, the theme is remembered and the direction isn't; the menu's copy) |
| `apps/docs/src/components/site/FrameworkIcon.tsx` | `src/components/landing/FrameworkIcon.svelte` (Svelte mark added) | ☑ done + tested |
| `apps/docs/src/components/site/FrameworkSwitcher.tsx` | `src/lib/site/FrameworkSwitcher.svelte` (header from md, and the menu) | ☑ done + tested (`frameworks.spec`) |
| `apps/docs/src/components/site/Icons.tsx` | `src/lib/site/Icon.svelte` | ☑ done + tested |
| `apps/docs/src/components/site/SiteFooter.tsx` | `src/lib/SiteFooter.svelte` | ☑ done + tested |
| `apps/docs/src/components/site/SiteHeader.tsx` | `src/lib/SiteHeader.svelte` | ☑ done + tested |
| `apps/docs/src/components/site/SponsorButton.tsx` | `src/lib/site/SponsorButton.svelte` | ☑ done + tested |
| `apps/docs/src/components/site/ThemeToggle.tsx` | `src/lib/site/ThemeToggle.svelte` | ☑ done + tested |
| `apps/docs/src/brand/frameworks.ts` | `src/lib/frameworks.ts` (Svelte added) | ☑ done + tested |
| `apps/docs/src/brand/gridTheme.ts` | `src/lib/gridTheme.ts` (used by the hero's live market and the bento theme picker, as React) | ☑ done + tested |
| `apps/docs/src/brand/links.ts` | `src/lib/site.ts` | ☑ done + tested |
| `apps/docs/src/brand/sponsors.ts` | inline in `src/components/landing/Sponsors.svelte` | ☑ done + tested |
| `apps/docs/src/styles/tokens.css` | `src/app.css` (brand tokens section) | ☑ done + tested |
| `apps/docs/scripts/generate-api.ts` | `scripts/generate-api.ts` (imports `typescript5`, D44) | ☑ done + tested (`generateApi.test.ts`, committed `api.json` checked current) |
| `apps/docs/scripts/make-icons.mjs` | — (React's rendered icons copied into `static/` byte for byte) | ⛔ not ported: the icon set is React's output, identical; regenerate in React and copy |
| `apps/docs/scripts/prerender.ts` | replaced by SvelteKit prerendering (D3) | ☑ done + tested |
| `apps/docs/scripts/seo-pages.ts` | SvelteKit prerender + `src/routes/sitemap.xml/+server.ts` + `<svelte:head>` (D3) | ☑ done + tested |
| `apps/docs/src/main.tsx` | `src/routes/+layout.svelte`, `+layout.ts` (prerender, `trailingSlash: 'never'`) | ☑ done + tested |
| `apps/docs/src/nav.ts` | `src/nav.ts` (+ `src/featureStatus.ts`) | ☑ done + tested (`nav.test.ts`, `featureStatus.test.ts`) |
| `apps/docs/src/index.css` | `src/app.css` | ☑ done + tested |
| `apps/docs/index.html` | `src/app.html` (stored theme applied before the page script) | ☑ done + tested |
| `apps/docs/vite.config.ts` | `vite.config.ts` (`sveltekit({...})`, mdsvex, shiki, D20) | ☑ done + tested |

| Item | React | Svelte target | Status |
| --- | --- | --- | --- |
| `/<slug>` served with 200 and no trailing slash, base `/svelte-gridwise/` | `seo-pages.ts` writes `<slug>.html` | SvelteKit `trailingSlash: 'never'` writes `<slug>.html` (D3); `site.spec` crawls the public build under the base | ☑ done + tested |
| `sitemap.xml`, noindex `404.html`, canonical + Open Graph per page | `seo-pages.ts` | prerendered `sitemap.xml/+server.ts` (ready pages only), adapter-static `fallback: '404.html'` with React's noindex tag added after the adapter runs (`vite.config.ts`), `<svelte:head>` from `nav.ts` with React's Open Graph and Twitter tags | ☑ done + tested (`seo.spec`) |
| Coming-soon pages: noindex, out of the sitemap, React's page linked as React | — (Svelte-only) | `src/lib/ComingSoon.svelte`, status from `src/featureStatus.ts` (D44) | ☑ done + tested (statuses from a list: `featureStatus.test.ts`, with a sample since no page is soon; noindex and the sitemap follow `statusOf`, checked on every page by `site.spec`. `ComingSoon.svelte` itself was pinned by `site-shell.spec` on `/hotkeys` until group 16 and has no live page now) |
| Soon badges (sidebar, props/ref tables) and `<Soon>` callouts in ready pages | — (Svelte-only) | `src/lib/Soon.svelte`, `SideNav.svelte`, `apiSoon.ts`; `featureStatus.test.ts` scans every ready page (D44) | ☑ done + tested |
| Spike pages kept out of the public site, their tests still run | — | `src/routes/spikes/` built only with `VITE_DOCS_SPIKES=1` (D44) | ☑ done + tested |
| Framework switcher with Svelte added | `brand/frameworks.ts` (React, Vue) | `src/lib/frameworks.ts` has `svelte`; `FrameworkSwitcher.svelte` in the header and menu links React, Vue and Angular; the React, Vue and Angular sites' switchers, landing "One grid, four frameworks" cards and getting-started notes link Svelte too, from `docs/framework-switcher-patches/{react,vue,angular}-gridwise.patch` applied in each repo by its owner (rule 9: those repos are never modified here) | ☑ done + tested: this site by `frameworks.spec`; the other three link Svelte since react-gridwise#73, vue-gridwise#34 and angular-gridwise#23 (merged 2026-12-26), each pinned by that repo's own `e2e/frameworks.spec.ts` (Svelte switcher link, "four frameworks" card, getting-started link). `repoWiring.test.ts` still pins that each patch adds the Svelte entry with repo-relative paths |
| API tables generated from `types.ts` | `scripts/generate-api.ts` → `src/generated/api.json` | same script on our `types.ts` | ☑ done + tested |
| Search metadata (`keywords`, `description`) | `nav.ts` | same, React-only wording rewritten for Svelte; the sidebar filter reads `keywords` | ☑ done + tested (the overview's description is pinned (`site-shell.spec`), every other page's comes from its nav `description` or its opening prose, as React's (`scripts/describe-page.ts`, `describePage.test.ts`, `seo.spec`); the keyword filter: `e2e/site-shell.spec.ts` 'the nav filter matches page titles and keywords') |
