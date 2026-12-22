# GridWise for Svelte (`@gridwise/svelte`) — design

Status: **approved** (user, 2026-12-22: "approve all recommendations"). Sections marked ★ were the ones to confirm;
the answers to Q1–Q6 are in `docs/DECISIONS.md`: `bind:config`, strings for `emptyState`/`loadingState`, React's data
contract, React's type names, re-exported render helpers, no `class`/`style` props.

## 1. Intent

`@gridwise/react` 4.7.1 (commit `aed373c`) is an AG Grid-style data grid on TanStack Table v9, TanStack Virtual,
dnd-kit and Tailwind v4. `@gridwise/vue` 2.7.1 ported it with full parity. This project builds **`@gridwise/svelte`**:
the same grid for Svelte 5, with every feature, prop, keyboard shortcut, CSS variable, docs page and live example a React
developer gets, through an API that feels native to Svelte 5. The behaviour is ported, not the React patterns.

Success means:
- every row of `docs/FEATURE_PARITY.md` is ☑ with a test behind it, or carries a written reason in `DECISIONS.md`;
- every one of React's 56 test files and 26 e2e specs has a Svelte twin with the same file and test names, or a written
  reason why not;
- a config saved by the React grid loads in the Svelte grid unchanged;
- the docs site has the same slugs, navigation, headings and examples, rewritten for Svelte.

## 2. Goals, non-goals, anti-goals

**Goals**
1. Full parity with React at the pinned commit, tracked row by row.
2. Idiomatic Svelte 5: runes, snippets, callback props, attachments, `bind:this`, contexts with getters.
3. The same repo shape, tools and process as the React and Vue repos.
4. Official Svelte packages for every dependency, bridged with thin wrappers where they differ.

**Non-goals**
- Features React doesn't have. Svelte-native additions are limited to the approved ones (`bind:config`, string
  empty/loading states, re-exported render helpers).
- Svelte 4 or legacy syntax (`export let`, `$:`, `<slot>`, `on:click`, `createEventDispatcher`).
- A shared `@gridwise/core` package (that would change the read-only React repo).
- Vue-only additions (`DECISIONS.md`, *Precedence*).

**Anti-goals** (a failure even if it "works")
- Behaviour that silently differs from React: other defaults, event order or payloads, keyboard handling or ARIA.
- CSS that drifts from React's.
- Deep reactivity on rows, or per-row work that isn't O(1), making the 10k-row live demo slower than React's.
- Stubs, `TODO`s, or a feature marked done without its tests.

## 3. Constraints

- `../react-gridwise` and `../vue-gridwise` are read-only. Patches for their framework switchers are handed to the user.
- Rules from both `CLAUDE.md` files, adapted in this repo's `CLAUDE.md`: tests first; ask before public API changes;
  never commit, push, tag or publish without being asked (the one-time Git setup was the exception); no Claude
  attribution; no secrets; lessons recorded.
- One phase per session on a feature branch; stop at the end of each phase for review.
- Repo `github.com/normanaranez/svelte-gridwise`, branch `master`; docs at `https://normanaranez.github.io/svelte-gridwise/`.

## 4. Repo layout (mirrors `react-gridwise`)

```
svelte-gridwise/
├─ packages/datagrid/                 # @gridwise/svelte
│  ├─ src/
│  │  ├─ index.ts  headless.ts  svelteQuery.svelte.ts  publicTypes.ts  types.ts  styles.css
│  │  ├─ DataGrid.svelte              # ← DataGrid.tsx
│  │  ├─ core/                        # pure files copied; useDataGrid.ts → useDataGrid.svelte.ts
│  │  ├─ components/{Body,Header,Menu,Overlay,Sidebar,Toolbar}/*.svelte
│  │  ├─ features/<area>/             # same folders; pure .ts copied, hooks → .svelte.ts, components → .svelte
│  │  └─ theme/{tokens.ts,presets/*,ThemeProvider.svelte}
│  ├─ tests/{unit,components,contracts,ssr,types}/
│  ├─ bench/run.ts
│  ├─ .size-limit.json  svelte.config.js  vite.config.ts  tsconfig.json  CHANGELOG.md
├─ apps/docs/                         # SvelteKit + adapter-static + mdsvex (★ D3)
│  ├─ src/{routes,lib,examples,components,brand,styles,generated}/  scripts/generate-api.ts
├─ examples/repro-template/           # Vite + Svelte bug-repro starter
├─ e2e/                               # Playwright specs, same names as React's
├─ scripts/check-core-drift.mjs  scripts/core-drift.json
├─ docs/{FEATURE_PARITY.md,DECISIONS.md,superpowers/{specs,plans}}
├─ .changeset/  .github/{workflows,ISSUE_TEMPLATE}/  CLAUDE.md  CONTRIBUTING.md  CODE_OF_CONDUCT.md  SECURITY.md  LICENSE  README.md
└─ package.json  pnpm-workspace.yaml  tsconfig.base.json  playwright.config.ts
```

File mapping rules: `Foo.tsx` → `Foo.svelte` in the same folder; a hook file → `.svelte.ts` when it uses runes; pure
modules keep their name. A React file holding several components becomes one `.svelte` per component, with small
helpers in a `<script module>` block, so each React file still has an obvious counterpart (`FEATURE_PARITY.md` §8).

## 5. Tooling

| Concern | React repo | Svelte repo |
| --- | --- | --- |
| Package manager | pnpm 12.28, workspaces | same |
| Language | TypeScript 7, strict, `noUncheckedIndexedAccess`, `verbatimModuleSyntax` | same `tsconfig.base.json`; `svelte-check` 4.8 (supports TS 7) |
| Library build | Vite lib mode + `tsc` declarations | `@sveltejs/package` (ships `.svelte`, `.js`, `.d.ts`, `svelte` condition) |
| CSS | Tailwind v4 CLI → `dist/styles.css` | same, `@source` scans `.svelte` |
| Tests | Vitest 5 + jsdom + Testing Library React | Vitest 5 + jsdom + `@testing-library/svelte` 5 (browser conditions for the client build), `svelte/server` for SSR |
| E2E | Playwright 1.65.2 in Docker, axe, visual snapshots | same image, pin and scripts |
| Lint | oxlint | oxlint (script code) + `svelte-check` |
| Size | size-limit | size-limit on a Vite-built fixture (D19) |
| Release | Changesets + GitHub Actions | same, minus the npm publish step until approved (D18) |
| Docs | Vite + React Router + MDX + shiki | SvelteKit + `adapter-static` + mdsvex + shiki (D3) |
| Drift | — | `scripts/check-core-drift.mjs` from Vue |

## 6. Public API ★

### 6.1 Package

- `@gridwise/svelte`, MIT, `"type": "module"`, ESM only, `"sideEffects": ["**/*.css"]`, `"private": true` until a release
  is asked for (D18).
- Exports:

```jsonc
// @sveltejs/package 4 writes runtime files to dist/src and declarations to dist/types.
"exports": {
  ".":              { "types": "./dist/types/index.d.ts",              "svelte": "./dist/src/index.js",              "default": "./dist/src/index.js" },
  "./headless":     { "types": "./dist/types/headless.d.ts",           "svelte": "./dist/src/headless.js",           "default": "./dist/src/headless.js" },
  "./svelte-query": { "types": "./dist/types/svelteQuery.svelte.d.ts", "svelte": "./dist/src/svelteQuery.svelte.js", "default": "./dist/src/svelteQuery.svelte.js" },
  "./styles.css": "./dist/styles.css",
  "./package.json": "./package.json"
}
```

- Peers: `svelte ^5.40.0`; optional `@tanstack/svelte-query >=6.0.0`.

### 6.2 Type changes forced by the framework (the only ones)

| React | Svelte | Where |
| --- | --- | --- |
| `ReactNode` | `Snippet` (with React's arguments) | `emptyState`, `loadingState`, `errorState`, `toolbar`, `renderDetail`, `treeData.column.renderLabel` |
| `ComponentType<CellEditorProps>` | `Component<CellEditorProps>` | `meta.editor` |
| `React.MouseEvent<HTMLElement>` | `MouseEvent` | `CellEventParams.event`, `onRowClick`, `onRowDoubleClick` |
| TanStack types from `@tanstack/react-table` | the same types from `@tanstack/svelte-table` | `GridColumnDef`, `GridRow`, `GridCell`, `GridHeader`, `GridColumn`; `DataGridInstance.table` is a `SvelteTable` |

Everything else is identical: `GridConfig` and its stored shape (`SCHEMA`, migrations), locale keys, `classNames` slots,
CSS variables, `data-dg-*` attributes, ARIA, default hotkeys, Tailwind class strings, storage key format.

### 6.3 `<DataGrid>`

`DataGrid.svelte` is generic: `<script lang="ts" generics="TData extends RowData">`. Props are `DataGridProps<TData>`
with the §6.2 changes; callbacks are callback props with React's names and arguments (D4); render props are snippets
(D5).

```svelte
<script lang="ts">
  import { DataGrid, type GridColumnDef } from '@gridwise/svelte';
  import '@gridwise/svelte/styles.css';

  type Person = { id: string; name: string; age: number };
  let rows = $state.raw<Person[]>([]);
  const columns: GridColumnDef<Person>[] = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
  ];
</script>

<DataGrid {columns} data={rows} getRowId={(r) => r.id} onSortChange={(s) => console.log(s)}>
  {#snippet emptyState()}<p>No people yet.</p>{/snippet}
  {#snippet toolbar(defaultToolbar)}
    <div class="flex items-center">{@render defaultToolbar()}<button>Add</button></div>
  {/snippet}
</DataGrid>
```

Custom cells: `cell: (ctx) => renderSnippet(priceCell, { value: ctx.getValue() })` or
`renderComponent(PriceCell, { value: ctx.getValue() })`, imported from `@gridwise/svelte` (Q5).

### 6.4 ★ Ref API through `bind:this` (D2)

```svelte
<script lang="ts">
  import { DataGrid, type DataGridRef } from '@gridwise/svelte';
  let grid = $state<DataGridRef<Person>>();
</script>

<button onclick={() => grid?.exportData({ format: 'csv' })}>Export</button>
<button onclick={() => grid?.openSidebar('filters')}>Filters</button>
<p>{grid?.views.activeView?.name ?? 'No view'}</p>
<DataGrid bind:this={grid} {columns} data={rows} getRowId={(r) => r.id} />
```

Inside `DataGrid.svelte`: `export function getConfig() { … }` for the 30 methods and `export const views: ViewsApi`
(live getters, immediate actions). `tests/types` checks that the exports satisfy `DataGridRef<TData>`.

### 6.5 ★ Headless: `createDataGrid` (D1)

```ts
function createDataGrid<TData extends RowData>(
  options: UseDataGridOptions<TData> | (() => UseDataGridOptions<TData>),
): DataGridInstance<TData>
```

```svelte
<script lang="ts">
  import { createDataGrid } from '@gridwise/svelte/headless';
  import { FlexRender } from '@gridwise/svelte'; // re-exported (Q5)
  let { people }: { people: Person[] } = $props();
  const grid = createDataGrid(() => ({ columns, data: people, getRowId: (r) => r.id, selectionMode: 'multiple' }));
</script>

{#each grid.rows as row (row.id)}
  <div role="row" aria-selected={grid.selection.isSelected(row.id)}>
    {#each row.getVisibleCells() as cell (cell.id)}<span role="gridcell"><FlexRender {cell} /></span>{/each}
  </div>
{/each}
<button onclick={() => grid.history.undo()} disabled={!grid.history.canUndo}>Undo</button>
```

The getter is read inside `$derived`, so any option change flows through; per-row code reads cached derived values, never
the getter (trap 7). Value members are getters: `const { rows } = grid` freezes `rows`; methods (`grid.actions.pinColumn`)
can be destructured.

### 6.6 `./svelte-query` (D1)

```ts
function createGridInfiniteQuery<TData>(options: UseGridInfiniteQueryOptions<TData> | (() => UseGridInfiniteQueryOptions<TData>)): GridInfiniteQuery<TData>
```

```svelte
<script lang="ts">
  import { createGridInfiniteQuery } from '@gridwise/svelte/svelte-query';
  const q = createGridInfiniteQuery({ queryKey: ['people'], fetchPage });
</script>
<DataGrid {columns} getRowId={(r) => r.id} dataSource={q.dataSource} {...q.gridProps} />
```

`q.dataSource` and `q.query` are getters. Behaviour is React's line for line. Needs a `QueryClientProvider` above, as
React needs one.

### 6.7 Theme provider

`<DataGridThemeProvider theme={materialTheme} colorMode="dark">{children}</DataGridThemeProvider>`, setting a context of
getters. A grid's own props win, as in React.

### 6.8 Data reactivity

Rows are held in `$state.raw`: TanStack and every callback get the app's own row objects. The grid updates when `data`
is a new array, as in React (in-place changes are not picked up, Q3). Changing a field inside a row is not picked up, as in
React. Docs recommend `let rows = $state.raw<Row[]>([])` and replacing the array.

## 7. Svelte rules (from the brief, enforced in review)

- Runes only. Compute with `$derived`; `$effect` only for real side effects, always cleaned up. Each React `useEffect` is
  first checked: is it derived state or an event handler?
- Reactive inputs to `.svelte.ts` functions are getters; never destructure them.
- Strict TS, `TData` generic through `generics`, no `any` in the public API.
- SSR-safe: no DOM, storage or fetch while rendering on the server. Browser-only state waits for mount, so hydration
  matches (Vue's `useClientReady` lesson).

## 8. Port traps and how each is handled

| # | Trap | Handling |
| --- | --- | --- |
| 1 | Virtualizer store emits the same mutated object | Derive values (`getVirtualItems()`), `setOptions` from an untracked effect (D13); spike: 10k rows update |
| 2 | dnd-kit's newer API; optimistic sorting moves DOM nodes | Start from Vue's files; keep the keyboard plugin only if the spike confirms (D14) |
| 3 | Hotkeys on the document; two grids; nested grids | Element attachments, target checks in `run`, `conflictBehavior: 'allow'`; contract and component tests (D11) |
| 4 | Bubbling focus events; `onChange` → `oninput`; `focusout` on unmount | `onfocusin`/`onfocusout`; a teardown flag ignores `focusout` while the editor unmounts |
| 5 | Live reads vs React's render snapshots | Snapshot where React's closure would (the edit move handler); `flushSync`/`tick` where React relies on commit timing |
| 6 | No automatic `px` | Write units in every inline style |
| 7 | Per-row cost | Cached derived option objects; O(1) id maps; the speed twins (`selectionPerf`, row drag) guard it |

## 9. Behaviour

Behaviour is React's, area by area (`FEATURE_PARITY.md` §7), including every lesson in React's `CLAUDE.md`; those lessons
are copied into this repo's `CLAUDE.md` because each one is a parity trap.

## 10. ★ Docs site (D3)

**Decided: SvelteKit 3 + `@sveltejs/adapter-static` + mdsvex** (user, 2026-12-22).

```ts
// apps/docs/vite.config.ts — SvelteKit 3 reads its config from the plugin (svelte.config.js is gone); mdsvex 1 is a
// Vite plugin; `#lib` comes from package.json subpath imports; the library is aliased to src in resolve.alias.
plugins: [
  tailwindcss(),
  mdsvex({ extensions: ['.svx'], templates: { default: '#lib/mdsvex/Page.svelte' } }),
  sveltekit({
    extensions: ['.svelte', '.svx'],
    adapter: adapter({ fallback: '404.html' }),        // noindex 404 page
    paths: { base: process.env.DOCS_BASE ?? '' },      // '/svelte-gridwise' in CI
    prerender: { entries: ['*'], handleHttpError: 'fail' },
  }),
],
// apps/docs/src/routes/+layout.ts
export const prerender = true;
export const trailingSlash = 'never'; // writes <slug>.html → GitHub Pages serves /<slug> with 200
```

- Routes: `src/routes/<slug>/+page.svx`, generated from the same `nav.ts`; head tags (title, description, canonical,
  Open Graph) from `nav.ts` in the layout's `<svelte:head>`; `src/routes/sitemap.xml/+server.ts` prerendered.
- Examples: `<Example name="BasicGrid" />` imports `../examples/BasicGrid.svelte` and its `?raw` source.
- Broken links fail the build (`handleHttpError: 'fail'`), which covers "no broken links".

**Fallback: plain Vite SPA** like the React and Vue sites: same structure, React's `seo-pages.ts` and `prerender.ts`
ported, and a router. With no official Svelte SPA router, that means a third-party router or a small hand-written one.

| | SvelteKit + adapter-static | Vite SPA |
| --- | --- | --- |
| Router | official (Kit) | third-party or hand-written |
| `/<slug>` 200, no slash | built in (`trailingSlash: 'never'`) | port `seo-pages.ts` |
| Prerendered content for SEO | built in, at build time, no browser | port `prerender.ts` (Chromium in Docker) |
| SSR coverage | every page renders the grid on the server | none beyond `tests/ssr` |
| Matches sibling sites' layout | no (`routes/`) | yes |
| Example constraints | must be SSR-safe | none |

## 11. Testing

- **Twins:** every React test file has a Svelte twin with the same file and test names (`FEATURE_PARITY.md` §9);
  assertions kept, only rendering and event firing change. Copied unit tests run unchanged.
- **Contracts:** `tests/contracts/` pins the official adapters' behaviour we rely on (hotkeys, pacer, virtual, table
  option sync, dnd-kit options), so an upgrade that changes them fails a test.
- **SSR:** `svelte/server` `render` for the 5 React cases, plus no storage or fetch on the server, plus hydration.
- **Types:** `tests/types` compiles consumer code against the built `.d.ts` (`DataGridRef` binding, generic inference).
- **E2E:** all 26 specs against the Svelte docs site, in the Playwright Docker image, with fresh visual baselines.
- **Full check:** lint, `svelte-check`, unit + component + contract + SSR tests, build, size, drift check, then e2e in
  Docker.

## 12. Order of work

See `docs/superpowers/plans/2026-12-22-svelte-port-phases.md`: 0 audit and design → 1 scaffold and spikes → 2 core →
3 headless → 4 UI by feature group → 5 docs → 6 e2e and release prep → 7 independent audit.

## 13. What can't be matched 1:1 (as far as known now)

1. **Column and chip siblings may not slide aside during a drag** if `OptimisticSortingPlugin` must go (it moves DOM
   nodes Svelte renders; Vue had to drop it). The drop result, keys, accent bar on the target and announcements stay
   the same. Confirmed or cleared by the Phase 1 spike.
2. **dnd-kit's live region lives in `document.body`**, not the grid's portal: the new `Accessibility` plugin has no
   container option (same as Vue). Same text, same timing.
3. **Hotkey display strings and edge cases may differ**: React runs `@tanstack/hotkeys` 0.47, `svelte-hotkeys` 1.1 runs
   core 1.1. Unknown until the contract tests run; any difference a wrapper can't hide is reported before use.
4. **`canUndo()`/`canRedo()` are always current**, not "as of the last render" (Vue has the same difference).
5. **Markup can't be written inline in a column definition**: a `.ts` file can't hold Svelte markup the way a `.tsx` file
   holds JSX, so custom cells need a snippet or a component (`renderSnippet`/`renderComponent`).
6. **A plain string isn't a snippet**: `emptyState="No rows"` works in React through `ReactNode`; the two props where
   React users do that accept `Snippet | string` (Q2).
7. **Portal events bubble through the DOM, not the component tree**: React's portals bubble synthetic events to React
   ancestors (a detail panel sees Escape from its popover). The portal element sits inside the grid root, so events reach
   the root but not the panel; the containment checks Vue added cover this.
8. **The landing page's comparison** names MUI X Data Grid, which is React-only; the Svelte page needs another column
   (decided in Phase 5).

## 14. Left to the builder

Internal file splits inside a feature folder (each React file keeps an obvious counterpart); how the grid UI context is
split into context keys; exact dnd-kit wiring within D14; the docs' visual design, which follows React's.
