<p align="center">
  <a href="https://normanaranez.github.io/svelte-gridwise/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/apps/docs/static/logo_with_name_dark.png">
      <img alt="GridWise" src="https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/apps/docs/static/logo_with_name.png" width="420">
    </picture>
  </a>
</p>

# @gridwise/svelte

[![npm version](https://img.shields.io/npm/v/@gridwise/svelte)](https://www.npmjs.com/package/@gridwise/svelte)
[![license: MIT](https://img.shields.io/npm/l/@gridwise/svelte)](https://github.com/normanaranez/svelte-gridwise/blob/master/LICENSE)
[![docs](https://img.shields.io/badge/docs-live%20demo-3355ff)](https://normanaranez.github.io/svelte-gridwise/)
[![Sponsor](https://img.shields.io/badge/Sponsor-♥-ea4aaa?logo=github)](https://github.com/sponsors/normanaranez)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-☕-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/normanaranez)
[![Contact me](https://img.shields.io/badge/Priority%20support-contact%20me-10b981?logo=maildotru&logoColor=white)](mailto:araneznorman12@gmail.com?subject=GridWise%20for%20Svelte)

An AG Grid-style data grid for Svelte 5, built on [TanStack Table](https://tanstack.com/table),
[TanStack Virtual](https://tanstack.com/virtual), [dnd-kit](https://dndkit.com) and Tailwind CSS. Ships a
batteries-included `<DataGrid>` component and a headless entry point for fully custom UIs. Written as idiomatic
Svelte 5: runes, snippets, callback props and `bind:this` for the grid's methods; works in SvelteKit, with server
rendering and prerendering, and in a plain Vite app.

It is the Svelte member of the GridWise family, next to
[`@gridwise/react`](https://github.com/normanaranez/react-gridwise),
[`@gridwise/vue`](https://github.com/normanaranez/vue-gridwise) and
[`@gridwise/angular`](https://github.com/normanaranez/angular-gridwise), with the same features, options and look.

**Documentation and live demos: <https://normanaranez.github.io/svelte-gridwise/>**

[Getting started](https://normanaranez.github.io/svelte-gridwise/getting-started) ·
[Props](https://normanaranez.github.io/svelte-gridwise/api/props) ·
[Tree data](https://normanaranez.github.io/svelte-gridwise/features/tree-data) ·
[Theming](https://normanaranez.github.io/svelte-gridwise/theming) ·
[Playground](https://normanaranez.github.io/svelte-gridwise/playground)

> **Status:** stable. Follows semantic versioning: only a major release breaks the API. Every feature of `@gridwise/react` is
> implemented and tested, as the [parity inventory](https://github.com/normanaranez/svelte-gridwise/blob/master/docs/FEATURE_PARITY.md)
> shows. See [Versioning & Upgrading](https://normanaranez.github.io/svelte-gridwise/versioning), which also lists what
> still differs from React, and the [changelog](https://normanaranez.github.io/svelte-gridwise/changelog).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/.github/assets/live-dark.png">
  <img alt="GridWise showing 10,000 rows of live market prices, updating about 12,000 cells a second" src="https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/.github/assets/live-light.png" width="100%">
</picture>

<sub>The live demo from the <a href="https://normanaranez.github.io/svelte-gridwise/">documentation home page</a>: 10,000 rows of mock prices, about 12,000 cell updates a second, measured live in your browser.</sub>

### A quick tour

Rows grouped by department, a quick search, and the sidebar's Columns panel open; the Filters and Views panels are one
click away.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/.github/assets/tour-dark.png">
  <img alt="A GridWise grid grouped by department and searched for &quot;a&quot;, with the sidebar's Columns panel open next to the Filters and Views tabs" src="https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/.github/assets/tour-light.png" width="100%">
</picture>

## Features

- **Fast with big data** — row and column virtualization, optional dynamic row heights.
- **Three data modes** — client-side `data`, server-side infinite loading via `fetchPage`, or an
  external loader (e.g. Svelte Query) via `dataSource`.
- **Sorting & filtering** — multi-column sort; text, number, date and set filters; floating
  filters and a global quick filter; client- or server-side.
- **Columns** — grouped headers, drag-to-reorder, resize, pin left/right, show/hide, per-column
  alignment, a header menu and a sidebar with Columns, Filters and Views panels.
- **Selection** — single/multiple row selection with checkboxes, select-all across pages,
  cell range selection and clipboard copy.
- **Tree data** — hierarchical rows from paths (`getDataPath`), nested `getChildren` or
  `getParentId`, with automatic parent rows, parent aggregates, tree-aware filtering and selection,
  and `treegrid` keyboard navigation.
- **Export** — CSV and Excel (`.xlsx`) export of selected, loaded or all rows.
- **Persistence & views** — save column layout, sort and filters to `localStorage`,
  `sessionStorage` or your own backend through a storage adapter; saved views; undo/redo;
  versioned config with migrations; `bind:config` to keep the layout in your own state.
- **Theming** — CSS-variable based tokens, light/dark mode, three densities, and presets
  matching Material, Ant Design, Bootstrap, Chakra and shadcn/ui; `DataGridThemeProvider` themes
  every grid inside it.
- **Accessible & international** — keyboard navigation, configurable hotkeys and a shortcuts
  dialog (`Shift+/`, `toolbarControls.shortcuts`, `openShortcuts()`; see [Hotkeys](https://normanaranez.github.io/svelte-gridwise/hotkeys)),
  ARIA grid semantics, localizable strings (`locale`) and RTL support (`dir="rtl"`).
- **Row grouping & aggregation** — group by any columns from the group bar, header menu or
  sidebar; sum/avg/min/max/count per group and in footer totals; tri-state group selection;
  lazy, paged server-side grouping with `fetchGroups`.
- **Cell editing** — text, number, date, select, checkbox and custom editors; validation;
  async saves with saving and error states; paste from Excel or Sheets, clear a range, and
  undo/redo; a row editing mode.
- **Master-detail** — expand a row into a panel with anything in it (a form, a chart, a nested
  grid) through a `renderDetail` snippet; one or many open at once, per-row `hasDetail`, and keyboard
  access in and out of the panel.
- **Snippets** — `toolbar`, `emptyState`, `loadingState`, `errorState` and `renderDetail`
  replace parts of the grid with your own markup.
- **Svelte Query adapter** — `@gridwise/svelte/svelte-query` for cached infinite loading.
- **Headless** — `@gridwise/svelte/headless` exposes `createDataGrid` and the filter, selection,
  clipboard, export and persistence helpers without any markup.
- **SvelteKit and SSR** — renders on the server, prerenders and hydrates.

## How it compares

The features other grids charge for, compared with the free tiers of AG Grid and TanStack Table.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/.github/assets/compare-dark.png">
  <img alt="Feature comparison of GridWise with the free tiers of AG Grid Community and TanStack Table. AG Grid Community needs Enterprise for set filters, row grouping, tree data, Excel export, cell range selection and master-detail rows; TanStack Table is headless and ships no UI for them. GridWise includes all of these free, along with cell editing and right-to-left layouts." src="https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/.github/assets/compare-light.png" width="100%">
</picture>

<sub>Free tiers only, checked 11 December 2026. The <a href="https://normanaranez.github.io/svelte-gridwise/">documentation home page</a> links the source for every row.</sub>

## What it looks like

Every grid below is the same `<DataGrid>` component. The look comes from theme tokens and cell renderers in the app's
own code; nothing is built into the library.

**Team directory:** custom colours, an 18px radius, 60px rows, and cell snippets for the avatar, status pill and rating bar.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/.github/assets/team-dark.png">
  <img alt="GridWise styled as a team directory with avatars, roles and status pills" src="https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/.github/assets/team-light.png" width="100%">
</picture>

**Expense ledger:** a solid navy header, ruled lines and compact 30px rows. Values are formatted for display but copy and export as plain numbers.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/.github/assets/ledger-dark.png">
  <img alt="GridWise styled as an expense ledger with debit, credit and running balance columns" src="https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/.github/assets/ledger-light.png" width="100%">
</picture>

**Tree data:** folders are created from each file's path, and folder sizes are the sum of the files inside them.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/.github/assets/tree-dark.png">
  <img alt="GridWise showing a file tree with expandable folders and summed folder sizes" src="https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/.github/assets/tree-light.png" width="100%">
</picture>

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

The stylesheet is precompiled — you don't need Tailwind in your app — and it has no global reset.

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

`columns` are TanStack Table column definitions; grid-specific options live in `meta`
(`align`, `filterType`, `dataType`, `valueFormatter`, `pinnable`, `editable`, ...).
See [ColumnDef & meta](https://normanaranez.github.io/svelte-gridwise/api/column-def).
`data` is compared by reference: to change rows, pass a new array.

### Server-side infinite loading

<!-- readme-example:infinite -->
```svelte
<script lang="ts">
  import { DataGrid, type FetchPage, type GridColumnDef } from '@gridwise/svelte';

  type Person = { id: string; name: string };
  const columns: GridColumnDef<Person>[] = [{ accessorKey: 'name', header: 'Name' }];

  const fetchPage: FetchPage<Person> = async ({ pageParam, pageSize, sorting, columnFilters, globalFilter, signal }) => {
    const res = await fetch('/api/people', {
      method: 'POST',
      body: JSON.stringify({ cursor: pageParam, pageSize, sorting, columnFilters, globalFilter }),
      signal,
    });
    const { rows, nextCursor, totalCount } = await res.json();
    return { rows, nextCursor, totalCount }; // nextCursor null/undefined = last page
  };
</script>

<DataGrid {columns} getRowId={(row) => row.id} pageSize={100} {fetchPage} />
```

Sorting and filtering default to server-side (`manualSorting` / `manualFiltering`) in this mode.

With Svelte Query, `createGridInfiniteQuery` from `@gridwise/svelte/svelte-query` wraps the same `fetchPage` in
`createInfiniteQuery` so pages are cached (a `QueryClientProvider` must be above it, as for any query):

<!-- readme-check:svelte-query -->
```svelte
<script lang="ts">
  import { DataGrid, type FetchPage, type GridColumnDef } from '@gridwise/svelte';
  import { createGridInfiniteQuery } from '@gridwise/svelte/svelte-query';

  type Person = { id: string; name: string };
  let { columns, fetchPage }: { columns: GridColumnDef<Person>[]; fetchPage: FetchPage<Person> } = $props();

  const people = createGridInfiniteQuery<Person>(() => ({ queryKey: ['people'], fetchPage, pageSize: 100 }));
</script>

<DataGrid {columns} getRowId={(row) => row.id} dataSource={people.dataSource} {...people.gridProps} />
```

### Imperative API

Bind the grid with `bind:this` to call `getConfig`, `setConfig`, `resetConfig`, `undo`, `redo`, `getSelectedRows`,
`selectAll`, `clearSelection`, `exportData`, `copySelection`, `autosizeColumns`, `scrollToRow`, `refresh` and more;
the bound value is typed as `DataGridRef`:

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

## Theming

Pick a preset, override individual tokens, or both. Tokens map to `--dg-*` CSS variables.

<!-- readme-example:theming -->
```svelte
<script lang="ts">
  import { DataGrid, DataGridThemeProvider, materialTheme, type GridColumnDef, type ThemeOverrides } from '@gridwise/svelte';

  type Person = { id: string; name: string };
  const columns: GridColumnDef<Person>[] = [{ accessorKey: 'name', header: 'Name' }];
  const people: Person[] = [{ id: '1', name: 'Ada Lovelace' }];

  // Overrides on top of a base theme
  const brand: ThemeOverrides = { base: materialTheme, light: { accent: '#7c3aed', radius: '10px' } };
</script>

<!-- One grid -->
<DataGrid theme={materialTheme} colorMode="dark" {columns} data={people} getRowId={(row) => row.id} />

<!-- Every grid inside the provider (a grid's own `theme` prop wins) -->
<DataGridThemeProvider theme={brand} colorMode="light" density="compact">
  <DataGrid {columns} data={people} getRowId={(row) => row.id} />
</DataGridThemeProvider>
```

Presets: `defaultTheme`, `materialTheme`, `antdTheme`, `bootstrapTheme`, `chakraTheme`,
`shadcnTheme` (also available as `themes.<name>`). For finer control, the `classNames` prop
lets you add classes to slots such as `root`, `header`, `row`, `cell` and `toolbar`.
See [Theming](https://normanaranez.github.io/svelte-gridwise/theming).

## Documentation

The full documentation, with a live Svelte example and its source on every page, is at
**<https://normanaranez.github.io/svelte-gridwise/>**.

- [Getting started](https://normanaranez.github.io/svelte-gridwise/getting-started)
- [Props](https://normanaranez.github.io/svelte-gridwise/api/props) · [Events](https://normanaranez.github.io/svelte-gridwise/api/events) · [Ref methods](https://normanaranez.github.io/svelte-gridwise/api/ref) · [GridConfig](https://normanaranez.github.io/svelte-gridwise/api/config)
- [Features](https://normanaranez.github.io/svelte-gridwise/features/infinite-scroll) · [Tree data](https://normanaranez.github.io/svelte-gridwise/features/tree-data) · [Theming](https://normanaranez.github.io/svelte-gridwise/theming) · [Hotkeys](https://normanaranez.github.io/svelte-gridwise/hotkeys) · [Headless](https://normanaranez.github.io/svelte-gridwise/headless) · [Performance](https://normanaranez.github.io/svelte-gridwise/performance)

The docs site lives in [`apps/docs`](https://github.com/normanaranez/svelte-gridwise/tree/master/apps/docs) and runs locally with `pnpm dev`.

## Developing this project

Requirements: Node 24.22+ (or 26.9+) and pnpm 12 (`corepack enable` picks up the version pinned in `package.json`).

```sh
pnpm install
pnpm dev          # docs site with every example
```

### Layout

| Path | What it is |
| --- | --- |
| [`packages/datagrid`](https://github.com/normanaranez/svelte-gridwise/tree/master/packages/datagrid) | The library: `src/` (components, core, features, theme), the `headless` and `svelte-query` entries, `tests/`, `bench/` and `size/` |
| [`apps/docs`](https://github.com/normanaranez/svelte-gridwise/tree/master/apps/docs) | Docs site (SvelteKit, mdsvex); examples live in `src/examples` |
| [`examples/repro-template`](https://github.com/normanaranez/svelte-gridwise/tree/master/examples/repro-template) | Minimal app to fork for bug reports |
| [`e2e`](https://github.com/normanaranez/svelte-gridwise/tree/master/e2e) | Playwright tests: interactions, accessibility (axe) and visual snapshots |
| [`.github`](https://github.com/normanaranez/svelte-gridwise/tree/master/.github) | CI, release and docs workflows; issue and PR templates; the README's pictures |

### Scripts

| Command | Does |
| --- | --- |
| `pnpm build` | Builds the library (with `styles.css`), then the docs |
| `pnpm typecheck` | Type-checks the library, its tests and the docs (`svelte-check`) |
| `pnpm lint` | Lints with oxlint |
| `pnpm test` | Library, SSR, contract and docs tests (Vitest) |
| `pnpm test:e2e` | Playwright tests against a production build of the docs |
| `pnpm test:e2e:docker` | The same tests inside Playwright's Docker image, exactly as CI runs them |
| `pnpm --filter @gridwise/svelte size` | Checks bundle sizes against their budgets |
| `pnpm --filter @gridwise/svelte test:pack` | Packs the library and installs it in a fresh Vite app and a fresh SvelteKit app |
| `pnpm check:drift` | Checks the modules and tests copied from `@gridwise/react` still match it |
| `pnpm changeset` | Records a change for the next release |

Visual snapshots are recorded in Playwright's Docker image so fonts match CI; update them with
`pnpm test:e2e:docker e2e/visual.spec.ts --update-snapshots` (needs Docker).
CI runs all of the above on every push and pull request.

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](https://github.com/normanaranez/svelte-gridwise/blob/master/CONTRIBUTING.md) and our
[Code of Conduct](https://github.com/normanaranez/svelte-gridwise/blob/master/CODE_OF_CONDUCT.md).

- Found a bug? Open an [issue](https://github.com/normanaranez/svelte-gridwise/issues) with a minimal reproduction — start from
  [`examples/repro-template`](https://github.com/normanaranez/svelte-gridwise/tree/master/examples/repro-template).
- Security issue? See [SECURITY.md](https://github.com/normanaranez/svelte-gridwise/blob/master/SECURITY.md) — please don't open a public issue.

## Priority support and custom features

**Need priority support or a custom feature? [Contact me](mailto:araneznorman12@gmail.com?subject=GridWise%20for%20Svelte)** and say what you need and by when.
Bug reports and questions are always welcome in [Issues](https://github.com/normanaranez/svelte-gridwise/issues)
and [Discussions](https://github.com/normanaranez/svelte-gridwise/discussions).

## Support this project

GridWise is free and open source, built and maintained in my spare time. If it saves you time or
powers something you ship, your support helps keep it maintained, fixed and growing with new features.
Thank you!

- ❤️ [Sponsor on GitHub](https://github.com/sponsors/normanaranez)
- ☕ [Buy me a coffee](https://buymeacoffee.com/normanaranez)

<a href="https://buymeacoffee.com/normanaranez"><img alt="Scan to buy me a coffee" src="https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/apps/docs/static/bmc_qr.png" width="160"></a>

## License

[MIT](https://github.com/normanaranez/svelte-gridwise/blob/master/LICENSE) © 2026 Norman Aranez
