# Decisions

Every dependency choice and every intentional difference from `@gridwise/react`, with the reason. The design is
[`superpowers/specs/2026-12-22-svelte-port-design.md`](superpowers/specs/2026-12-22-svelte-port-design.md); this file
records what was decided or found while building it.

Source of truth: `@gridwise/react` 4.7.1 at commit `aed373c` (pinned 2026-12-22; `origin/master` was still `aed373c`
that day). Precedent: `@gridwise/vue` 2.7.1 at `f1723be`.

Status of each entry: **decided**, **proposed** (waiting for the user; none left), or **gated** (decided, confirmed by a Phase 1
spike). Starred entries (★) are the ones the brief asked to confirm in Phase 0. The user approved every Phase 0
recommendation on 2026-12-22 ("approve all recommendations"), including the answers to Q1–Q6.

## Precedence

- React decides **what** the grid does. Where Vue and React differ, React wins unless a Vue DECISIONS entry gives a
  reason that also holds for Svelte. Vue shows **how** a non-React port solved a problem.
- Vue-only additions are **not** ported: the `GridWise` plugin and `GlobalComponents` typing (Vue mechanics), the
  `elementPlusTheme` preset (a Vue-ecosystem library, asked for by the user for Vue only), `DataGridComponentProps`,
  `DataGridEmits`, `DataGridSlots` (Vue's prop/emit/slot split, which Svelte doesn't have), and keeping both a slot and a
  render-function prop for each render prop (Svelte has one mechanism: snippets). *(decided)*
- Vue fixes React lacks are not ported unless asked: the theme provider's `density` as a starting density, and dropping a
  lifted row when `rowDrag` turns off. React's behaviour is ported, and each case is listed in `FEATURE_PARITY.md`. *(decided)*

## Dependencies (checked on npm 2026-12-22)

| React | Svelte | Version | Why |
| --- | --- | --- | --- |
| `@tanstack/react-table` ^9.3.1 | `@tanstack/svelte-table` | ^9.3.5 | Official adapter, same v9 line. `createTable`, `FlexRender`, `renderSnippet`, `renderComponent`; state reads through `table.atoms.<slice>.get()` and `table.store.get()`, options synced in `$effect.pre` |
| `@tanstack/react-virtual` ^3.14 | `@tanstack/svelte-virtual` | ^3.14.4 | Official adapter. Returns a `Readable` store of a mutated `Virtualizer` (trap 1, D13) |
| `@tanstack/react-pacer` ^0.24 | `@tanstack/svelte-pacer` | ^0.2.0 | Official adapter. No `use*Callback` helpers: `createDebouncer(fn, { wait }).maybeExecute()` and `createThrottler(fn, { wait, leading, trailing }).maybeExecute()`, cancelled on unmount (D12) |
| `@tanstack/react-hotkeys` ^0.35 (core `@tanstack/hotkeys` 0.47) | `@tanstack/svelte-hotkeys` | ^1.1.0 (core 1.1.0) | Official adapter, a newer major than React's core. Behaviour is pinned by contract tests before use (D11) |
| `@tanstack/react-query` (optional peer) | `@tanstack/svelte-query` (optional peer) | `>=6.0.0` (dev 6.4.12) | Official adapter. `createInfiniteQuery(() => options)` |
| `@dnd-kit/core` 6, `sortable` 10, `modifiers` 9, `utilities` 3 | `@dnd-kit/svelte` + `@dnd-kit/dom`, `@dnd-kit/abstract`, `@dnd-kit/collision` | **exact** `0.5.4` each | Official Svelte package of the newer dnd-kit API (the generation Vue uses). Pre-1.0, so every dnd-kit package is pinned to the same exact version (D14) |
| `write-excel-file` ^4.1 | same | ^4.1.10 | Framework-free; kept behind a lazy `import()` |
| Testing Library React | `@testing-library/svelte` | ^5.4.2 | Official counterpart; same queries keep assertions identical |
| MDX + React | mdsvex | ^1.2.0 | MDX has no Svelte runtime; mdsvex is Svelte's Markdown-with-components preprocessor |

- **`svelte` peer range: `^5.40.0`** *(decided)*: the highest minimum among runtime dependencies
  (`@tanstack/svelte-hotkeys` `^5.40.0`; `svelte-table` `^5.0.0`, `svelte-pacer` and `svelte-query` `^5.25.0`,
  `@dnd-kit/svelte` `^5.29.0`). The repo develops on 5.63.0. `@sveltejs/vite-plugin-svelte` 7 wants `^5.46.4`, but that
  is the consumer's build tool, not our runtime.
- **Bridge, don't swap** *(decided)*: a gap in an official adapter is closed by a thin wrapper on top of it. If a wrapper
  can't match React, the work stops and the user is told; the library is never replaced (brief, and Vue rule 10).

## API (Phase 0)

### ★ D1 — `useDataGrid` → `createDataGrid`, `useGridInfiniteQuery` → `createGridInfiniteQuery` *(decided 2026-12-22, user)*

Svelte's own libraries name these `create*` (`createTable`, `createVirtualizer`, `createInfiniteQuery`, `createHotkeys`).
`createDataGrid` takes `MaybeGetter<UseDataGridOptions<TData>>`: a getter `() => ({ … })` (reactive) or a plain object
(static unless it has getters, as `createTable`'s options do). It returns one object whose value members are getters
(`grid.rows`, `grid.config`, …) and whose methods are stable. Type names stay React's (`UseDataGridOptions`,
`DataGridInstance`, `UseGridInfiniteQueryOptions`, `GridInfiniteQuery`), so shared code and the API tables match (Q4).

### ★ D2 — The ref API is exported from `DataGrid.svelte` and used through `bind:this` *(decided 2026-12-22, user)*

All 31 `DataGridRef` members keep their names and signatures: 30 `export function`s and `export const views` (a live
object whose fields are getters and whose actions apply at once, as React's `flushSync` object does). Apps type the
binding as `DataGridRef<Row>`; a type test checks that the component's exports satisfy it. `canUndo()`/`canRedo()` read
live state instead of "as of the last render" (the same difference Vue documents).

### ★ D3 — Docs site: SvelteKit with `adapter-static` *(decided 2026-12-22, user)*

Recommended over a plain Vite SPA, because:
- SvelteKit is Svelte's official router. A Vite SPA would need a third-party router or a hand-written one, which goes
  against the official-library rule the brief sets for every other dependency.
- It prerenders every page at build time with `trailingSlash: 'never'`, which writes `<slug>.html`: exactly what React's
  `scripts/seo-pages.ts` produces so GitHub Pages serves `/<slug>` with a 200. React's `scripts/prerender.ts` (a
  Chromium pass in Docker) is no longer needed.
- Every docs page then renders the grid on the server at build time, so the library's SSR safety is exercised on all 46
  pages and ~60 examples, not only in `tests/ssr`.
- It is still Vite (`@sveltejs/kit/vite`), so the build, `?raw` source imports and the dev server stay the same.

Costs: the site's folder layout (`src/routes/<slug>/+page.svx`) differs from the React and Vue sites; examples must be
SSR-safe (timers and live data start in `onMount`/effects, which they should be anyway); the e2e `seo.spec` twin must
check SvelteKit's output. The user ruled out meta-frameworks for the **Vue** docs ("use the vite always"); for Svelte the user approved
SvelteKit on 2026-12-22 for the reasons above.

### D4 — Props and callbacks *(decided 2026-12-22, user)*

Every `DataGridProps` member keeps its name, type, default and JSDoc. Callbacks are callback props with React's exact
arguments (`onRowClick`, `onConfigChange`, …); no `createEventDispatcher`. `React.MouseEvent<HTMLElement>` becomes
`MouseEvent`. `'aria-label'` stays a prop of that name (destructured as `ariaLabel` inside the component). The only
additions are the approved Svelte-native ones: `bind:config` (Q1), strings for `emptyState`/`loadingState` (Q2) and the
re-exported render helpers (Q5).

### D5 — Render props become snippets with the same names and arguments *(decided 2026-12-22, user)*

| React | Svelte type |
| --- | --- |
| `emptyState?: ReactNode` | `emptyState?: Snippet` |
| `loadingState?: ReactNode` | `loadingState?: Snippet` |
| `errorState?: (error, retry) => ReactNode` | `errorState?: Snippet<[error: unknown, retry: () => void]>` |
| `toolbar?: (defaultToolbar: ReactNode) => ReactNode` | `toolbar?: Snippet<[defaultToolbar: Snippet]>` |
| `renderDetail?: (row) => ReactNode` | `renderDetail?: Snippet<[row: GridRow<TData>]>` |
| `treeData.column.renderLabel?: (row, label) => ReactNode` | `renderLabel?: Snippet<[row: GridRow<TData>, label: string]>` |

Column `header`/`cell`/`footer`/`aggregatedCell` return a string, `renderSnippet(…)` or `renderComponent(…)`.
`meta.editor` takes a `Component<CellEditorProps>`.

### D6 — Contexts pass getters *(decided)*

`setContext`/`getContext` with objects whose members are getters, so consumers stay reactive without stores. The theme
provider is a component only (`DataGridThemeProvider`, with a `children` snippet), as in React; no
`setDataGridTheme()` export.

## Building and tooling

- **D7 — Package build** *(decided)*: `@sveltejs/package` (`svelte-package -i src -o dist`), so the package ships
  `.svelte` files, compiled `.svelte.ts` → `.js`, `.d.ts` files and a `svelte` export condition. `styles.css` is built
  with the Tailwind v4 CLI, as React does. Entries: `.`, `./headless`, `./svelte-query`, `./styles.css`,
  `./package.json`.
- **D8 — TypeScript 7 with `svelte-check` 4.8** *(decided 2026-12-22, verified in Phase 1)*: `svelte-check` declares
  `typescript ^7.1.0` support and `@sveltejs/package` 4 depends on TS 7, so no TS 5.9 pin should be needed (Vue's G1).
- **D9 — Portals** *(decided 2026-12-22, user)*: an attachment (`{@attach portal(() => ui.portal)}`) moves a popover, menu, dialog or
  drag preview into the grid's own portal element inside the root, so theme variables apply, and moves it back out on
  teardown. Nothing is portalled during SSR (no portal element exists yet), as in React, where the portal node is set
  after mount.
- **D10 — Cell error boundary** *(decided 2026-12-22, user)*: `<svelte:boundary onerror={…}>` with a `failed` snippet showing the error
  mark and calling `onRenderError(error, { rowId, columnId })`. A Phase 1 spike checks that a throwing `renderSnippet` or
  `renderComponent` cell inside `FlexRender` is caught and that the rest of the grid keeps rendering.
- **D11 — Hotkeys** *(decided 2026-12-22, gated by the Phase 1 spike)*: `createHotkeysAttachment` on the grid root and body
  (React passes target refs; `createHotkeys` alone listens on the document), with `ignoreInputs: true`,
  `preventDefault: false` and `conflictBehavior: 'allow'` (core 1.1 warns on conflicts by default, which two grids on one
  page would trigger). The target filter stays in `run`. Contract tests (`tests/contracts/hotkeys.test.ts`) pin exact
  modifiers (Ctrl+Meta+Z doesn't fire Mod+Z), `ignoreInputs`, `event.target` visibility, cleanup, two grids and a nested
  grid, `Shift+/` at runtime, and `formatForDisplay` strings against `@tanstack/hotkeys` 0.47's. A difference that a
  wrapper can't remove is reported, not worked around.
- **D12 — Pacer bridge** *(decided 2026-12-22, user)*: debounce (filters 300 ms, sizing 200 ms, config save) and throttle (resize and
  pointer 16 ms, leading and trailing) through `createDebouncer`/`createThrottler`, pinned by contract tests against
  React's timeline, as Vue's G3 did.
- **D13 — Virtualizer store** *(decided 2026-12-22, user)*: `createVirtualizer` is created once; components derive what they need
  (`$virtualizer.getVirtualItems()`, `getTotalSize()`), never `$derived($virtualizer)`; option changes go through
  `setOptions` from an effect that reads the store with `get()`/`untrack`, so it can't loop.
- **D14 — dnd-kit** *(decided 2026-12-22, gated by the Phase 1 spike)*: start from Vue's `HeaderDndContext.vue`, `GroupPanel.vue`,
  `GroupChip.vue` and `SidebarTree.vue`. `PointerSensor` with a 6 px distance constraint, the keyboard plugin (Space
  lifts; Enter keeps sorting), axis locks from `@dnd-kit/abstract/modifiers`, sibling-only drops through `accept` and
  `closestCenter`, announcements. Each sortable gets `plugins: [SortableKeyboardPlugin]` without
  `OptimisticSortingPlugin` if the spike shows it moves DOM nodes Svelte owns (Vue's finding).
- **D15 — Row data** *(decided 2026-12-22, user)*: rows are held in `$state.raw` and reach TanStack and callbacks as the app's own
  objects; nothing deep-proxies or mutates them. The grid updates when `data` is a new array, as in React. In-place
  changes to a `$state` array are not picked up (Q3).
- **D16 — Drift check** *(decided)*: `scripts/check-core-drift.mjs` and `scripts/core-drift.json` are ported from Vue,
  with the substitution `@tanstack/react-table` → `@tanstack/svelte-table`, `react: "aed373c"`, and CI checking out
  React at the pin.
- **D17 — Warnings say `[svelte-gridwise]`** *(decided)*, as Vue's say `[vue-gridwise]`.
- **D18 — Unpublishable until asked** *(decided)*: `packages/datagrid/package.json` has `"private": true` (pinned by a
  test) until the user asks for a release, and no workflow publishes to npm until the user approves it in Phase 6.
- **D19 — Size budgets** *(decided)*: measured, then proposed (brief). `size-limit`'s presets bundle with esbuild, which
  can't compile `.svelte`, so Phase 1 measures through a fixture app built by Vite with `@sveltejs/vite-plugin-svelte`
  (size-limit `file` preset on its output), and records the method here.

## Phase 0 questions (answered 2026-12-22: the user approved every recommendation)

- **Q1 — `bind:config`.** **Decided: yes.** React has `config` + `onConfigChange`; Vue added `v-model:config`. Chosen: make `config`
  `$bindable()`, so `<DataGrid bind:config />` works, while `config` + `onConfigChange` behave exactly as in React.
- **Q2 — Strings for `emptyState` and `loadingState`.** **Decided: yes.** React's `ReactNode` accepts a plain string
  (`emptyState="No rows"`). Chosen: `Snippet | string` for these two only.
- **Q3 — In-place changes to `data`.** **Decided: React's contract.** Chosen: React's contract (replace the array), documented with `$state.raw`. The
  alternative also picks up `push`/`splice` on a deep `$state` array, at the cost of proxied rows reaching TanStack.
- **Q4 — Type names.** **Decided: React's names.** Chosen: keep React's (`UseDataGridOptions`, `UseGridInfiniteQueryOptions`). Alternative:
  `CreateDataGridOptions` / `CreateGridInfiniteQueryOptions`, with React's names as aliases.
- **Q5 — Re-export `renderSnippet`, `renderComponent` and `FlexRender`.** **Decided: yes.** `FlexRender` recognises them with
  `instanceof`, so an app that imports them from its own copy of `@tanstack/svelte-table` (a different version) renders
  `[object Object]`. Chosen: re-export all three from `@gridwise/svelte` and document importing them from there.
- **Q6 — `class`/`style` on `<DataGrid>`.** **Decided: none.** React has no `className`/`style` props (only `classNames.root`); Vue gets
  them for free. Chosen: none, as React.
