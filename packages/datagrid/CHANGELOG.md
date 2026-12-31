# @gridwise/svelte

## 1.9.1

### Patch Changes

- [#73](https://github.com/normanaranez/svelte-gridwise/pull/73) [`4d3cdf1`](https://github.com/normanaranez/svelte-gridwise/commit/4d3cdf1615746f11a54421c7cfcded47e6e58900) Thanks [@normanaranez](https://github.com/normanaranez)! - `aria-rowcount` now counts the rows left by a search or filter on client data, instead of all rows.

## 1.9.0

### Minor Changes

- [#69](https://github.com/normanaranez/svelte-gridwise/pull/69) [`33dd3e6`](https://github.com/normanaranez/svelte-gridwise/commit/33dd3e6c281e8550c54342dd6e317cbfc85bdff3) Thanks [@normanaranez](https://github.com/normanaranez)! - - `density` on `DataGridThemeProvider` now works: it is the density each grid below it starts with. A grid's own `initialConfig`, a saved layout and the user's choice win over it. If you pass `density` today, your grids change to it.
  - `@gridwise/svelte/headless` exports `isColumnFilterValue`, `isFilterEmpty`, `toDayKey` and `toText` as functions. They were exported as types only, so they couldn't be called.
  - Muted text in the default theme is easier to read on hovered and selected rows: it now meets WCAG AA (4.5:1) there. Comes with `@gridwise/core` 0.10.1.

## 1.8.0

### Minor Changes

- [#65](https://github.com/normanaranez/svelte-gridwise/pull/65) [`bf86e73`](https://github.com/normanaranez/svelte-gridwise/commit/bf86e73a85898aa76978a0fc2635a4113da87dfc) Thanks [@normanaranez](https://github.com/normanaranez)! - Export options: `exportData` takes `columns` (in your order, hidden ones too), `csvDelimiter`, `csvDecimal` and `sheetName`, and `exportDefaults` sets options for every export, including the toolbar's and the cell menu's.
  
  Fixed:
  
  - On a server grid, exporting the selected rows after "select all" across pages now writes all of them, through `fetchAllForExport`. It wrote only the loaded ones. With row grouping or tree data it still writes the loaded ones.
  - That export leaves out rows `isRowSelectable` rejects.
  - Excel files show the time of dates that have one, instead of only the day. A `Date` made from a day in UTC, such as `new Date('2026-03-15')`, has a time in other time zones: use local midnight for plain days.

## 1.7.0

### Minor Changes

- [#63](https://github.com/normanaranez/svelte-gridwise/pull/63) [`1892260`](https://github.com/normanaranez/svelte-gridwise/commit/1892260355c9c15a7a38322d83caab97829db8c2) Thanks [@normanaranez](https://github.com/normanaranez)! - `dateFilterPresets` chooses which presets date filters offer. Six are new: `yesterday`, `last30Days`, `lastMonth`, `thisQuarter`, `thisYear` and `lastYear`. Without it, users see the same three as before. On a server grid, offer only the presets the server knows. Also, chips and the floating filter row no longer show an old date after a preset was picked from the menu, and a date typed in the floating row now replaces a preset.

## 1.6.1

### Patch Changes

- [#61](https://github.com/normanaranez/svelte-gridwise/pull/61) [`2f0d5cf`](https://github.com/normanaranez/svelte-gridwise/commit/2f0d5cf4f7c84803327e521cc6f7f29865dca355) Thanks [@normanaranez](https://github.com/normanaranez)! - Chips for a filter with two conditions read correctly in Spanish ("u Hoy") and Arabic ("and" written together with the next word).

## 1.6.0

### Minor Changes

- [#59](https://github.com/normanaranez/svelte-gridwise/pull/59) [`53d63de`](https://github.com/normanaranez/svelte-gridwise/commit/53d63de7f29bacae04df277947d7daf50b9857d4) Thanks [@normanaranez](https://github.com/normanaranez)! - `filterConditions={2}` lets users filter a text, number or date column by two conditions joined by "and" or "or", such as "greater than 30 and less than 50". Off by default. Filters keep the extra conditions in `join` and `more`; a server has to handle them before you turn this on for a server grid. The filter popup also stays inside the window when its content grows.

### Patch Changes

- [#58](https://github.com/normanaranez/svelte-gridwise/pull/58) [`a2d526a`](https://github.com/normanaranez/svelte-gridwise/commit/a2d526acd3549bbbd3d28cc7c77a2aa0d1d627f0) Thanks [@normanaranez](https://github.com/normanaranez)! - Filter editors keep a condition chosen before its value. "Greater than" used to jump back to "Equals" until a value was typed. Sections in the sidebar's Filters tab also stay open when you empty their value; they open when a filter arrives, and after that only you close them.

## 1.5.0

### Minor Changes

- [#55](https://github.com/normanaranez/svelte-gridwise/pull/55) [`88c84b6`](https://github.com/normanaranez/svelte-gridwise/commit/88c84b6cf02a0914a42c88d00ce504cdb4857345) Thanks [@normanaranez](https://github.com/normanaranez)! - `showSelectionSummary` shows the average, count, minimum, maximum and sum of the selected cells below the grid, as in Excel. It is off by default.

## 1.4.0

### Minor Changes

- [#53](https://github.com/normanaranez/svelte-gridwise/pull/53) [`db5a952`](https://github.com/normanaranez/svelte-gridwise/commit/db5a9520e94d796b8f21fddb0144780089f0ba14) Thanks [@normanaranez](https://github.com/normanaranez)! - Ready-made languages: import `de`, `fr`, `es`, `ja` or `ar` and pass it as `locale`. The screen-reader texts for dragging columns, which were always English, are now locale strings too.
  
  The pin menu in the columns sidebar has a maximum width, so long texts no longer squeeze out the column names.

## 1.3.0

### Minor Changes

- [#51](https://github.com/normanaranez/svelte-gridwise/pull/51) [`e1065d7`](https://github.com/normanaranez/svelte-gridwise/commit/e1065d78d08fe7ab1eb982e466038311e347a66e) Thanks [@normanaranez](https://github.com/normanaranez)! - `fillHandle="series"` continues a series of numbers or dates when the fill handle is dragged: `2, 3` gives `4, 5`. `fillHandle` on its own still copies.

## 1.2.0

### Minor Changes

- [#49](https://github.com/normanaranez/svelte-gridwise/pull/49) [`3e6e8f2`](https://github.com/normanaranez/svelte-gridwise/commit/3e6e8f2ee1d49b9aee74e7f1524f62f57702de05) Thanks [@normanaranez](https://github.com/normanaranez)! - - Searches ignore accents: "jose" finds "José" in the quick search, in set filters and in the column list. Column text filters still tell accents apart.
  - `min` and `max` aggregations find the earliest and latest date, from `Date` values and ISO date strings.
  - Fixed: copied and exported dates could be a day early in time zones east of UTC. In CSV, a date without a time is now written as `2026-03-15`.
  - Fixed: copying cells uses `meta.exportValue` when a column has one, as the docs say.
  - Fixed: an invalid date is copied and exported as a blank, and no longer makes the export fail.

## 1.1.0

### Minor Changes

- [#47](https://github.com/normanaranez/svelte-gridwise/pull/47) [`991a34f`](https://github.com/normanaranez/svelte-gridwise/commit/991a34f370a72b307119309ed956f645d017a295) Thanks [@normanaranez](https://github.com/normanaranez)! - Users can rename columns with `columnRenaming`: **Rename column** in the header menu, or `F2` on a header. The new title is saved with the layout (`config.columnLabels`) and used in menus, filters and exports, and the column's id doesn't change. Lock a column with `meta: { renamable: false }`, or rename from code with `grid.actions.renameColumn`.

### Patch Changes

- [#46](https://github.com/normanaranez/svelte-gridwise/pull/46) [`1a1fa4b`](https://github.com/normanaranez/svelte-gridwise/commit/1a1fa4bcaa7c4d226ab0d9728ec6e7b9d6835164) Thanks [@normanaranez](https://github.com/normanaranez)! - Bug fixes:
  
  - A layout change made less than 300 ms before the grid goes away is now saved. It used to be lost.
  - With a nested grid whose row ids match the outer grid's, keyboard focus and row drops stay in the outer grid.
  - Dropping a header on the group panel is announced as "on the group-by panel", not with the panel's internal id.
  - A detail panel's row number, as screen readers announce it, matches its row with pinned rows and on later pages.

## 1.0.2

### Patch Changes

- [#44](https://github.com/normanaranez/svelte-gridwise/pull/44) [`e0b6d94`](https://github.com/normanaranez/svelte-gridwise/commit/e0b6d94eff1f39c55309cfd4b7a95e494527f37e) Thanks [@normanaranez](https://github.com/normanaranez)! - The saved-config and development-warning code now also comes from `@gridwise/core`, and the `esm-env` dependency is gone. The public API is unchanged.

## 1.0.1

### Patch Changes

- [#42](https://github.com/normanaranez/svelte-gridwise/pull/42) [`6ea03e1`](https://github.com/normanaranez/svelte-gridwise/commit/6ea03e144536f0de2746a4e1a3b74c9a939b0838) Thanks [@normanaranez](https://github.com/normanaranez)! - The framework-independent logic now comes from `@gridwise/core`, a new dependency. The public API and behaviour are unchanged.

## 1.0.0

### Major Changes

- [#39](https://github.com/normanaranez/svelte-gridwise/pull/39) [`b63861a`](https://github.com/normanaranez/svelte-gridwise/commit/b63861a14a0cd60da928348d8d7c291245df37d7) Thanks [@normanaranez](https://github.com/normanaranez)! - **1.0: the API is stable.** Every feature of `@gridwise/react` is ported and tested (see the [parity inventory](https://github.com/normanaranez/svelte-gridwise/blob/master/docs/FEATURE_PARITY.md)). From here on the public API follows semantic versioning: only a major release breaks anything, a minor release adds features and a patch release fixes bugs. A renamed prop or value keeps working, marked `@deprecated` so your editor strikes it through, until the next major release. See [Versioning & Upgrading](https://normanaranez.github.io/svelte-gridwise/versioning) for what counts as the public API.
  
  No breaking changes from 0.3.2: nothing is removed or renamed, so upgrading needs no code changes. The one deprecated option, `toolbarControls.sidebarToggle`, does nothing since the sidebar got its own button strip (as in `@gridwise/react` since 4.6); it still warns once in development and keeps working until the next major release.

## 0.3.2

### Patch Changes

- [#37](https://github.com/normanaranez/svelte-gridwise/pull/37) [`591883b`](https://github.com/normanaranez/svelte-gridwise/commit/591883bf5f724a0e91e69e63e8af0d8245a91e0b) Thanks [@normanaranez](https://github.com/normanaranez)! - The npm page now follows the same layout as the other GridWise packages (`@gridwise/react`, `@gridwise/vue` and `@gridwise/angular`). The table of differences in syntax from React moved to the docs site's [Getting Started](https://normanaranez.github.io/svelte-gridwise/getting-started#coming-from-react) page, and the known limits to [Versioning & Upgrading](https://normanaranez.github.io/svelte-gridwise/versioning#differences-from-react).

## 0.3.1

### Patch Changes

- [#35](https://github.com/normanaranez/svelte-gridwise/pull/35) [`0903192`](https://github.com/normanaranez/svelte-gridwise/commit/09031927397bc1d0a8d76124e97b9f8e4adb5c9b) Thanks [@normanaranez](https://github.com/normanaranez)! - The npm page has a new README in the same layout as the other GridWise packages, with screenshots of the Svelte grid. Each grid now uses one key listener for column drags instead of one per header, and changed drag announcement options take effect without remounting.

## 0.3.0

### Minor Changes

- [#29](https://github.com/normanaranez/svelte-gridwise/pull/29) [`18e0286`](https://github.com/normanaranez/svelte-gridwise/commit/18e0286bf9aa312c7b7d24a97bff7ce0a4f1dcf6) Thanks [@normanaranez](https://github.com/normanaranez)! - New: `bind:config`. Bind the grid's layout to your own state and it stays in step both ways:
  
  ```svelte
  <script lang="ts">
    import { DataGrid, type GridConfigInput } from '@gridwise/svelte';
    let config = $state.raw<GridConfigInput>();
  </script>
  
  <DataGrid {columns} {data} getRowId={(r) => r.id} bind:config />
  ```
  
  The grid writes every layout change (sorting, filters, column order, sizes, visibility and pinning, density, views, undo and redo, a stored config loading) to your variable, exactly when `onConfigChange` fires and with the same config. Whatever you write to it is what the grid shows, so your own buttons can change the layout by assigning it. `onConfigChange` still fires alongside the binding, and writing back the config it gives you is safe. A binding that starts unset leaves the grid on `initialConfig` or its stored layout until the first change. Your own writes to the bound value are shown but, as with React's controlled `config`, not saved to `storage` and not undoable; use the grid's `setConfig(...)` for that. Without `bind:` in markup, and with `mount()` given a plain props object, `config` with `onConfigChange` works exactly as before, as in the React grid; a `$state` props object passed to `mount()` binds every bindable prop, `config` included, as Svelte does for any component. See the [Config Persistence docs](https://normanaranez.github.io/svelte-gridwise/features/persistence).
  
  The README's "Coming soon" list is now empty.

- [#27](https://github.com/normanaranez/svelte-gridwise/pull/27) [`527c218`](https://github.com/normanaranez/svelte-gridwise/commit/527c218597155f90b87ddf5779ed88dbc19ce4f1) Thanks [@normanaranez](https://github.com/normanaranez)! - New: `DataGridThemeProvider` themes every grid in your app at once. Wrap your app (or any part of it) and every `DataGrid` inside takes its `theme` and `colorMode`:
  
  ```svelte
  <DataGridThemeProvider theme={themes.material} colorMode="dark">
    <App />
  </DataGridThemeProvider>
  ```
  
  A grid's own `theme` and `colorMode` props still win over the provider's, and the nearest provider replaces any outer one (nothing is merged, as in `@gridwise/react`). When the provider's props change, the grids inside follow, and it renders the same on the server as in the browser. Its `density` prop has no effect, as in `@gridwise/react`: set a grid's starting density with `initialConfig.density`.
  
  Fixed: the screen-reader instructions on the group panel's chips now follow a change of `locale`; before, they kept the first locale's wording.
  
  Translations (`locale`) and right-to-left layouts (`dir="rtl"`) already worked in 0.2.0. They are now covered by tests: the grid's strings are checked against the locale group by group, and right-to-left layouts are checked in a real browser (the left and right arrow keys swap, start-pinned columns sit on the right, and dragging a resize handle follows the mirrored layout). The docs site's examples can now be switched to any theme preset or to right-to-left from the header.

### Patch Changes

- [#31](https://github.com/normanaranez/svelte-gridwise/pull/31) [`cfd4abb`](https://github.com/normanaranez/svelte-gridwise/commit/cfd4abbc67c3b4c09e0bf22884f0958e50c1f02b) Thanks [@normanaranez](https://github.com/normanaranez)! - The built-in columns now come in the same order as in `@gridwise/react`: the row drag grip, then the detail expand button, then the selection checkbox. They were reversed. In a set filter, "(Select all)" no longer shows ticked after you click it while the search matches no values.

- [#31](https://github.com/normanaranez/svelte-gridwise/pull/31) [`cfd4abb`](https://github.com/normanaranez/svelte-gridwise/commit/cfd4abbc67c3b4c09e0bf22884f0958e50c1f02b) Thanks [@normanaranez](https://github.com/normanaranez)! - Drag and drop is now accessible the way it is in `@gridwise/react`. Column headers, the sidebar's column tree and the group chips:
  
  - keep their screen-reader instructions and live region inside the grid, not in `document.body`;
  - announce moves at once, without a half-second delay;
  - carry React's ARIA attributes. The sidebar's grip is a "sortable" button, pressed only while it is dragged, and no handle has `aria-grabbed` any more.
  
  Pressing Enter on a column you picked up with the keyboard now drops it and sorts it, as in React. The configuration's `hydrated` flag stays true when `storage` is added after mount, as in React. The deprecated `toolbarControls.sidebarToggle` warning now uses React's text.

- [#30](https://github.com/normanaranez/svelte-gridwise/pull/30) [`cbcc7a5`](https://github.com/normanaranez/svelte-gridwise/commit/cbcc7a5fd92ae06e40b82e4284a381ffca64558f) Thanks [@normanaranez](https://github.com/normanaranez)! - Screen readers now hear "Picked up row group …" when a group-panel chip is lifted, and "Picked up column …" when a column header is. Until now the announcement that the chip or column was over its own place replaced it before it was read.

## 0.2.0

### Minor Changes

- [#23](https://github.com/normanaranez/svelte-gridwise/pull/23) [`1f532c1`](https://github.com/normanaranez/svelte-gridwise/commit/1f532c1ab710cae2bf88c453543c6b3ca28c6262) Thanks [@normanaranez](https://github.com/normanaranez)! - New: a keyboard shortcuts dialog. Press `?` (`Shift+/`) inside a grid, click the toolbar's new keyboard shortcuts button (`toolbarControls={{ shortcuts: true }}`), or call the new `grid.openShortcuts()` from your own controls to see every shortcut the grid answers, with any bindings you changed. The dialog keeps focus inside until you close it with Escape or its close button, then gives focus back. `toolbarControls.shortcuts`, `hotkeys.bindings.help` and `openShortcuts()` no longer warn that they are coming soon.
  
  The other default shortcuts already worked in 0.1.0; they are now tested and documented one by one. Each can be turned off with `hotkeys={{ bindings: { action: null } }}`, and every one but paste can be moved to another key the same way (`hotkeys={{ enabled: false }}` turns them all off, paste included). `Mod` is ⌘ on macOS and Ctrl elsewhere:
  
  - Copy `Mod+C`, paste `Mod+V` (editable columns; pasting follows the browser's own shortcut, so `paste` can only be turned off), clear cells `Delete`, fill down `Mod+D` (with `fillHandle`)
  - Select all `Mod+A`, toggle row selection `Space`
  - Search `Mod+F`, open the column filter `Alt+ArrowDown`
  - Align left, center, right `Mod+Shift+L`, `Mod+Shift+C`, `Mod+Shift+R`; cycle pinning `Mod+Shift+P`
  - Toggle the sidebar `Mod+B`, export `Mod+E`
  - Undo `Mod+Z`, redo `Mod+Shift+Z`
  - Open or close a detail panel or a group or tree row `Alt+Enter`
  - Shortcuts help `Shift+/` (`?`), new with the dialog
  
  Navigation keys are fixed: the arrow keys (`Shift` extends a cell range), `Home`, `End`, `PageUp`, `PageDown`, `Mod+Home` and `Mod+End`. The docs' Hotkeys page lists them all, with an example that rebinds the sidebar to `Mod+Shift+S` and turns export off.

### Patch Changes

- [#22](https://github.com/normanaranez/svelte-gridwise/pull/22) [`7ec35b8`](https://github.com/normanaranez/svelte-gridwise/commit/7ec35b8eeff54a7e5e68750eca3c6412c8f5fa75) Thanks [@normanaranez](https://github.com/normanaranez)! - Screen readers and accessibility checkers no longer flag an empty, loading or failed grid: the "No rows", loading and error messages now sit in a row and cell of the grid, and the loading skeleton is hidden from assistive technology (the grid itself is marked busy). The sidebar's column list items are now in proper lists.

## 0.1.0

### Minor Changes

- [#20](https://github.com/normanaranez/svelte-gridwise/pull/20) [`7460c0d`](https://github.com/normanaranez/svelte-gridwise/commit/7460c0d97e9cd836c661b881a4368f696797f74c) Thanks [@normanaranez](https://github.com/normanaranez)! - **First release.** `@gridwise/svelte` brings GridWise, the data grid of `@gridwise/react`, to Svelte 5. This early release ships the features listed as "Available now" in the [README](https://github.com/normanaranez/svelte-gridwise#readme); the rest are typed but still coming, and warn once in development when you use them (`[svelte-gridwise] "x" is coming soon and has no effect yet.`). Until 1.0.0, a minor release may change the API.
