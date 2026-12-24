# @gridwise/svelte

[![npm version](https://img.shields.io/npm/v/@gridwise/svelte)](https://www.npmjs.com/package/@gridwise/svelte)
[![license: MIT](https://img.shields.io/npm/l/@gridwise/svelte)](https://github.com/normanaranez/svelte-gridwise/blob/master/LICENSE)

An AG Grid-style data grid for Svelte 5, built on [TanStack Table](https://tanstack.com/table),
[TanStack Virtual](https://tanstack.com/virtual), [dnd-kit](https://dndkit.com) and Tailwind CSS. It ships a
batteries-included `<DataGrid>` component and a headless entry point for fully custom UIs.

It is the Svelte edition of [`@gridwise/react`](https://github.com/normanaranez/react-gridwise), with the same
features, options and look, written as idiomatic Svelte 5: runes, snippets, callback props and `bind:this` for the
grid's methods.

> **Status: early release (0.x).** Most of the grid is here and tested; the features under
> [Coming soon](#coming-soon) are not finished yet. Using one of them does nothing except log a warning in
> development, such as `[svelte-gridwise] "openShortcuts" is coming soon and has no effect yet.` Until 1.0.0, a minor
> release may change the API; every change is in the
> [changelog](https://github.com/normanaranez/svelte-gridwise/blob/master/packages/datagrid/CHANGELOG.md).
>
> The [Svelte documentation site](https://normanaranez.github.io/svelte-gridwise/) has a page for every feature, with
> live Svelte examples and their source. Pages and sections for the features still coming are marked "Soon" and link
> the [`@gridwise/react` documentation](https://normanaranez.github.io/react-gridwise/), which describes the same
> options; only the syntax differs (see [From React to Svelte](#from-react-to-svelte)).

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
  backend; saved views; a versioned config with migrations; a controlled `config` prop. Layouts are interchangeable
  with the React and Vue grids.
- **Theming:** CSS-variable tokens, light and dark mode, three densities, and presets matching Material, Ant Design,
  Bootstrap, Chakra and shadcn/ui.
- **International:** every text translatable through `locale`, and right-to-left layouts with `dir="rtl"`.
- **Keyboard:** arrow keys and Shift+arrows for ranges (left-to-right layouts), Enter/F2 and typing to edit, Escape,
  Space to select a row, Alt+Enter to open a detail panel, Mod+Z to undo, Delete to clear, and configurable `hotkeys`
  (see the limits below).
- **Headless:** `@gridwise/svelte/headless` exposes `createDataGrid` and the filter, selection, clipboard, export and
  storage helpers without any markup.
- **SSR:** renders on the server and hydrates in SvelteKit.

## Coming soon

These names are already in the types, so code written against them keeps compiling, but they do nothing yet and warn
once in development:

- **Keyboard shortcuts dialog:** `toolbarControls.shortcuts`, the grid method `openShortcuts()` and the `help`
  shortcut (`Shift+/`, `hotkeys.bindings.help`).
  ([React docs](https://normanaranez.github.io/react-gridwise/hotkeys))

Also not there yet:

- **`DataGridThemeProvider`**, to set the theme, colour mode and density for every grid inside it. For now, pass
  `theme`, `colorMode` and `initialConfig.density` to each grid.
  ([React docs](https://normanaranez.github.io/react-gridwise/theming))
- **`bind:config`**. Use the `config` prop with `onConfigChange` for a controlled config.

## Known limits

- **Keyboard navigation and accessibility aren't finished.** The keys listed above work and are tested. Home, End,
  PageUp, PageDown, Mod+Home, Mod+End and the shortcuts for copy, select all, search, alignment, pinning, the sidebar,
  redo and export are implemented but not yet verified, nor are arrow keys in right-to-left layouts or Alt+Enter on
  group and tree rows. A full keyboard and screen-reader pass comes with the shortcuts dialog.
- **Few browser (end-to-end) tests yet.** Everything above is tested in a simulated DOM (jsdom). In a real browser, a
  basic grid's hydration is checked and every page of the docs site is loaded with its live examples (no console
  errors, axe passing in light and dark), but dragging, scrolling and keyboard use aren't tested there yet. Dragging
  columns, group-panel chips and sidebar columns is tested with the keyboard only; row drag and the fill handle with
  simulated pointer events and the keyboard.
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
