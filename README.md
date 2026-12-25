# @gridwise/svelte

[![npm version](https://img.shields.io/npm/v/@gridwise/svelte)](https://www.npmjs.com/package/@gridwise/svelte)
[![license: MIT](https://img.shields.io/npm/l/@gridwise/svelte)](https://github.com/normanaranez/svelte-gridwise/blob/master/LICENSE)

An AG Grid-style data grid for Svelte 5, built on [TanStack Table](https://tanstack.com/table),
[TanStack Virtual](https://tanstack.com/virtual), [dnd-kit](https://dndkit.com) and Tailwind CSS. It ships a
batteries-included `<DataGrid>` component and a headless entry point for fully custom UIs.

It is the Svelte edition of [`@gridwise/react`](https://github.com/normanaranez/react-gridwise), with the same
features, options and look, written as idiomatic Svelte 5: runes, snippets, callback props and `bind:this` for the
grid's methods.

> **Status: early release (0.x).** Every feature of `@gridwise/react` is implemented in this release, though not every
> detail of the parity is tested yet; [Known limits](#known-limits) lists the parity checks still open, what is still
> to be checked in a real browser and the performance budgets still to come. Until 1.0.0, a minor release may change the API; every change is in the
> [changelog](https://github.com/normanaranez/svelte-gridwise/blob/master/packages/datagrid/CHANGELOG.md).
>
> The [Svelte documentation site](https://normanaranez.github.io/svelte-gridwise/) has a page for every feature, with
> live Svelte examples and their source. The
> [`@gridwise/react` documentation](https://normanaranez.github.io/react-gridwise/) describes the same options; only
> the syntax differs (see [From React to Svelte](#from-react-to-svelte)).

## Install

```sh
npm install @gridwise/svelte
# or
pnpm add @gridwise/svelte
# or
yarn add @gridwise/svelte
# or
bun add @gridwise/svelte
```

**Requirements:** Svelte 5.56 or newer (the package ships `.svelte` files that your app compiles, and they use syntax
added in 5.56; tested with 5.63). It works in SvelteKit, including server rendering and prerendering, and in a plain
Vite + Svelte app. `@tanstack/svelte-query` 6 is optional and only needed for the Svelte Query adapter.

Import the stylesheet once, for example in your root layout:

```ts
import '@gridwise/svelte/styles.css';
```

The stylesheet is precompiled, so your app doesn't need Tailwind.

## Quick start

<!-- readme-example:quick-start -->
```svelte
<script lang="ts">
  import { DataGrid, localStorageAdapter, type GridColumnDef } from '@gridwise/svelte';
  import '@gridwise/svelte/styles.css';

  interface Person {
    id: string;
    name: string;
    age: number;
    department: string;
    joined: string;
  }

  const columns: GridColumnDef<Person>[] = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'age', header: 'Age', size: 90, meta: { dataType: 'number' } },
    { accessorKey: 'department', header: 'Department', meta: { filterType: 'set' } },
    { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
  ];

  const people: Person[] = [
    { id: '1', name: 'Ada Lovelace', age: 36, department: 'Engineering', joined: '2019-03-14' },
    { id: '2', name: 'Alan Turing', age: 41, department: 'Research', joined: '2020-11-23' },
    { id: '3', name: 'Grace Hopper', age: 85, department: 'Engineering', joined: '2018-06-01' },
  ];

  // Keeps the column layout, sort and filters between visits. Leave out `storage` to turn it off.
  const storage = localStorageAdapter();
</script>

<DataGrid
  {columns}
  data={people}
  getRowId={(row) => row.id}
  height={420}
  selectionMode="multiple"
  checkboxSelection
  {storage}
  storageKey="people-grid"
  onSelectionChange={(_selection, rows) => console.log(rows)}
/>
```

`columns` are TanStack Table column definitions; grid options live in `meta` (`align`, `filterType`, `dataType`,
`valueFormatter`, `editable`, …). The grid's methods (`exportData`, `scrollToRow`, `setConfig`, …) are reached with
`bind:this`, typed as `DataGridRef`:

<!-- readme-example:ref -->
```svelte
<script lang="ts">
  import { DataGrid, type DataGridRef, type GridColumnDef } from '@gridwise/svelte';

  type Person = { id: string; name: string };
  const columns: GridColumnDef<Person>[] = [{ accessorKey: 'name', header: 'Name' }];
  const people: Person[] = [{ id: '1', name: 'Ada Lovelace' }];

  let grid: DataGridRef<Person> | undefined = $state();
</script>

<button onclick={() => grid?.exportData({ format: 'csv' })}>Export CSV</button>
<DataGrid bind:this={grid} {columns} data={people} getRowId={(row) => row.id} />
```

### From React to Svelte

Everything keeps its React name. What changes is only how you pass it:

| `@gridwise/react` | `@gridwise/svelte` |
| --- | --- |
| `<DataGrid ref={gridRef} />` | `<DataGrid bind:this={grid} />` |
| `config={config} onConfigChange={setConfig}` | the same, or `bind:config` (both ways in one binding) |
| `cell: (c) => <b>{c.getValue()}</b>` | `cell: (c) => renderSnippet(bold, c.getValue())` or `renderComponent(Bold, { value: c.getValue() })` |
| `emptyState={<p>Nothing</p>}` | `emptyState={nothing}` (a snippet) or a plain string |
| `renderDetail={(row) => <Detail row={row} />}` | `renderDetail={detail}` (a snippet that gets the row) |
| `useDataGrid(options)` | `createDataGrid(() => options)` from `@gridwise/svelte/headless` |
| `@gridwise/react/react-query` | `@gridwise/svelte/svelte-query` |

`renderSnippet`, `renderComponent` and `FlexRender` are exported by `@gridwise/svelte`; import them from there, not
from `@tanstack/svelte-table`, so the grid and your cells share one copy.

## Available now

Each of these is covered by the package's tests:

- **Three data modes:** client-side `data`; server-side infinite loading with `fetchPage`; an external loader (such as
  Svelte Query, through `@gridwise/svelte/svelte-query`) with `dataSource`. Loading, empty and error states, as text
  or snippets.
- **Fast with big data:** row and column virtualization, optional dynamic row heights, `scrollToRow`.
- **Pagination:** client-side and server-side (`totalCount` or cursors), with a pager.
- **Sorting and filtering:** multi-column sort; text, number, date and set filters; floating filters, filter chips and
  a quick search; on the client or the server.
- **Columns:** grouped headers, reorder, resize, autosize, fit to width, pin left or right, show and hide, alignment,
  column colours, a header menu and a cell menu.
- **Toolbar and sidebar:** quick search, undo/redo, density and export controls (`toolbarControls`); a sidebar with
  Columns, Filters and Views panels; your own controls through the grid's methods.
- **Selection:** single or multiple rows with checkboxes, select-all across pages, cell ranges, copy as TSV (with
  headers if you like).
- **Cell editing:** text, number, date, select, checkbox and custom editor components; validation; async saves; row
  editing; paste from Excel or Sheets; fill handle; Delete clears; undo and redo.
- **Row grouping and aggregation:** group panel, sum/average/min/max/count per group and in footer totals, lazy and
  paged server-side grouping with `fetchGroups`.
- **Tree data:** rows from paths, nested children or parent ids, with parent aggregates and tree-aware filtering and
  selection.
- **Master-detail:** expand a row into a panel with anything in it, including a nested grid.
- **Row drag:** reorder rows by pointer or keyboard, including into tree parents.
- **Pinned rows:** rows fixed at the top or bottom.
- **Export:** CSV and Excel (`.xlsx`) of selected, loaded or all rows.
- **Persistence and saved views:** save the layout, sort and filters to `localStorage`, `sessionStorage` or your own
  backend; saved views; a versioned config with migrations; a controlled `config` prop with `onConfigChange`, or
  `bind:config` to keep the layout in your own state both ways. Layouts are interchangeable with the React and Vue
  grids.
- **Theming:** CSS-variable tokens, light and dark mode, three densities, and presets matching Material, Ant Design,
  Bootstrap, Chakra and shadcn/ui; `DataGridThemeProvider` sets the theme and colour mode for every grid inside it (a
  grid's own props win). See the [Theming docs](https://normanaranez.github.io/svelte-gridwise/theming).
- **International:** every text translatable through `locale` (merged over the English defaults, with `code` for
  number and date formats), and right-to-left layouts with `dir="rtl"`: mirrored layout, pinned columns and column
  resizing, and swapped left and right arrow keys.
- **Keyboard and accessibility:** full keyboard use: arrow keys, Home, End, PageUp, PageDown, Mod+Home and Mod+End
  (Shift+arrows extend a range), Enter/F2 and typing to edit, every default shortcut (copy, paste, select all, search,
  filter, alignment, pinning, the sidebar, undo/redo, export, fill down, detail panels), each one off and all but
  paste rebindable through `hotkeys`, and a keyboard shortcuts dialog (`Shift+/`, `toolbarControls.shortcuts`, `openShortcuts()`).
  ARIA `grid`/`treegrid` roles with row and column counts, sort and selection states, and screen-reader
  announcements. See the [Hotkeys docs](https://normanaranez.github.io/svelte-gridwise/hotkeys).
- **Headless:** `@gridwise/svelte/headless` exposes `createDataGrid` and the filter, selection, clipboard, export and
  storage helpers without any markup.
- **SSR:** renders on the server and hydrates in SvelteKit.

## Coming soon

Nothing right now: everything that was listed here has landed. New work is tracked in the
[issues](https://github.com/normanaranez/svelte-gridwise/issues).

## Known limits

- **Few browser (end-to-end) tests yet.** Everything above is tested in a simulated DOM (jsdom). In a real browser, a
  basic grid's hydration is checked, every page of the docs site is loaded with its live examples (no console
  errors, axe passing in light and dark), and keyboard navigation through a large virtualized grid, the shortcuts
  dialog, right-to-left layouts (arrow keys, pinned columns, resizing) and the grid's ARIA are tested, and so are
  sorting, column drags (pointer and keyboard), resizing, pinning, cell editing, copy and paste, the cell menu, the
  fill handle, column colours, `fitColumns`, row grouping (headers dropped on the group panel, chips dragged by
  pointer and keyboard, with their announcements), master-detail, pagination, pinned rows, row drag, tree data and
  the views panel, and each of the six theme presets is compared with screenshots in light and dark. Pointer
  dragging of sidebar columns isn't tested there yet: they are tested with the keyboard only.
- **Some parity checks are still open.** A few rows of the
  [parity inventory](https://github.com/normanaranez/svelte-gridwise/blob/master/docs/FEATURE_PARITY.md) aren't
  covered by tests yet: that every class string and `data-dg-*` attribute matches the React grid's, that server data
  sorts and filters on the server by default, and the skeleton rows shown while more rows load. The features work;
  these are the checks that they match React exactly.
- **No performance budgets yet.** The bundle size limits and benchmarks that `@gridwise/react` publishes are still to
  come.

## Other GridWise packages

| Package | For | Docs |
| --- | --- | --- |
| [`@gridwise/react`](https://www.npmjs.com/package/@gridwise/react) | React 18+ | <https://normanaranez.github.io/react-gridwise/> |
| [`@gridwise/vue`](https://www.npmjs.com/package/@gridwise/vue) | Vue 3.5+ | <https://normanaranez.github.io/vue-gridwise/> |
| [`@gridwise/svelte`](https://www.npmjs.com/package/@gridwise/svelte) | Svelte 5.56+ | <https://normanaranez.github.io/svelte-gridwise/> |

## Contributing

Issues and pull requests are welcome at <https://github.com/normanaranez/svelte-gridwise>. See
[CONTRIBUTING.md](https://github.com/normanaranez/svelte-gridwise/blob/master/CONTRIBUTING.md).

## License

[MIT](https://github.com/normanaranez/svelte-gridwise/blob/master/LICENSE)
