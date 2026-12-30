# Decisions

Every dependency choice and every intentional difference from `@gridwise/react`, with the reason. The design is
[`superpowers/specs/2026-12-22-svelte-port-design.md`](superpowers/specs/2026-12-22-svelte-port-design.md); this file
records what was decided or found while building it.

Source of truth: `@gridwise/react` 4.16.0 at commit `c33b8fa` since 2026-12-30; first 4.7.1 at `aed373c` (pinned 2026-12-22; `origin/master` was still `aed373c`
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
- Vue fixes React lacks are not ported unless asked: dropping a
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
| `write-excel-file` ^4.1 | through `@gridwise/core` | ^4.1.21 | Framework-free; kept behind a lazy `import()` |
| Testing Library React | `@testing-library/svelte` | ^5.4.2 | Official counterpart; same queries keep assertions identical |
| MDX + React | mdsvex | ^1.2.0 | MDX has no Svelte runtime; mdsvex is Svelte's Markdown-with-components preprocessor |
| `typescript5` (`npm:typescript@5.9.3`, docs dev) | same | `5.9.3` | Docs only, as React's: `scripts/generate-api.ts` reads `types.ts` with the compiler API, which TypeScript 7 doesn't have. `src/generated/api.json` is committed (typecheck runs before build in CI) and a test checks it is current |

- **`svelte` peer range: `^5.56.0`** *(decided; raised from `^5.40.0` on 2026-12-24 before the first release)*: apps
  compile the shipped `.svelte` files with their own Svelte, so the minimum is the oldest compiler that accepts our
  source. Declaration tags (`{const x = $derived(...)}`, used instead of the deprecated `{@const}`) fail on 5.55 and
  compile on 5.56 (every file in `dist/src` compiled with each release from 5.40 to 5.63). That is above the runtime
  dependencies' minimums (`@tanstack/svelte-hotkeys` `^5.40.0`; `svelte-table` `^5.0.0`, `svelte-pacer` and
  `svelte-query` `^5.25.0`, `@dnd-kit/svelte` `^5.29.0`). `packageManifest.test.ts` keeps the floor while the tags are
  used. The repo develops and tests on 5.63.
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
  `typescript ^7.1.0` support and `@sveltejs/package` 4 depends on TS 7, so no TS 5.9 pin is needed (Vue's G1).
  Verified in Phase 1: it needs `@sveltejs/ts-content-mapper` in each tsconfig's `contentMappers`, or it checks no
  `.svelte` file. Apps need `vite/client` in `types` for `import '@gridwise/svelte/styles.css'` (Vite's templates have it).
- **D9 — Portals** *(decided 2026-12-22, user)*: an attachment (`{@attach portal(() => ui.portal)}`) moves a popover, menu, dialog or
  drag preview into the grid's own portal element inside the root, so theme variables apply, and moves it back out on
  teardown. Nothing is portalled during SSR (no portal element exists yet), as in React, where the portal node is set
  after mount.
- **D10 — Cell error boundary** *(decided 2026-12-22, user)*: `<svelte:boundary onerror={…}>` with a `failed` snippet showing the error
  mark and calling `onRenderError(error, { rowId, columnId })`. A Phase 1 spike checks that a throwing `renderSnippet` or
  `renderComponent` cell inside `FlexRender` is caught and that the rest of the grid keeps rendering. **Verified in
  Phase 1** (`tests/contracts/boundary.test.ts`): caught on the client, siblings render, `onerror` gets the error, and
  `{#key cell.getValue()}` around the boundary gives React's `resetKey` retry. On the server a boundary renders `failed`
  only when `render()` gets `transformError` (the default re-throws); React's `renderToString` doesn't use error
  boundaries either. Phase 4 decides whether the grid catches cell errors itself during SSR.
- **D11 — Hotkeys** *(decided 2026-12-22, gated by the Phase 1 spike)*: `createHotkeysAttachment` on the grid root and body
  (React passes target refs; `createHotkeys` alone listens on the document), with `ignoreInputs: true`,
  `preventDefault: false` and `conflictBehavior: 'allow'`, as React passes for configurable actions. Core 1.1 warns
  when the same keys are registered twice on one target (a user rebinding an action onto a taken key, React's
  `MasterDetail` rebinding test); two grids never conflict, since each attachment has its own target. The target filter stays in `run`. Contract tests (`tests/contracts/hotkeys.test.ts`) pin exact
  modifiers (Ctrl+Meta+Z doesn't fire Mod+Z), `ignoreInputs`, `event.target` visibility, cleanup, two grids and a nested
  grid, `Shift+/` at runtime, and `formatForDisplay` strings against `@tanstack/hotkeys` 0.47's. A difference that a
  wrapper can't remove is reported, not worked around. **Verified in Phase 1**: the attachment registers with
  `afterDelegatedHandlers: true`, as React's does; core 1.1 already isolates a nested grid (innermost target wins), but
  React's detail-panel check in `run` is still needed for plain panel content; `formatForDisplay` matches 0.47 for the
  default shortcuts on mac and windows. No difference needed a wrapper.
- **D12 — Pacer bridge** *(decided 2026-12-22, user)*: debounce (filters 300 ms, sizing 200 ms, config save) and throttle (resize and
  pointer 16 ms, leading and trailing) through `createDebouncer`/`createThrottler`, pinned by contract tests against
  React's timeline, as Vue's G3 did. svelte-pacer 0.2 and react-pacer 0.24 wrap the same `@tanstack/pacer` 0.23.1 core.
- **D13 — Virtualizer store** *(decided 2026-12-22, user)*: `createVirtualizer` is created once; components derive what they need
  (`$virtualizer.getVirtualItems()`, `getTotalSize()`), never `$derived($virtualizer)`; option changes go through
  `setOptions` from an effect that reads the store with `get()`/`untrack`, so it can't loop. The effect also reads the
  scroll element and passes it to `setOptions`, because svelte-virtual reads `getScrollElement` again only there: a
  replaced scroller (an empty-state swap, a layout change) is otherwise never watched. Phase 1 found that
  `$derived($virtualizer)` renders nothing at all, not merely stale rows. The virtualizer renders no rows on the
  server (there is no scroll element), as in React.
- **D14 — dnd-kit** *(decided 2026-12-22, gated by the Phase 1 spike)*: start from Vue's `HeaderDndContext.vue`, `GroupPanel.vue`,
  `GroupChip.vue` and `SidebarTree.vue`. `PointerSensor` with a 6 px distance constraint, the keyboard plugin (Space
  lifts; Enter keeps sorting, and on a lifted header both sorts and drops, as React's handler runs before dnd-kit's
  document listener; dnd-kit/dom listens in the capture phase, so the header sorts from a window capture listener,
  Phase 7 audit M1, `ColumnDrag.test.ts` and `e2e/grid.spec.ts` 'Enter on a picked-up header…'), axis locks from `@dnd-kit/abstract/modifiers`, sibling-only drops through `accept` and
  `closestCenter`, announcements. `OptimisticSortingPlugin` stays off: `@dnd-kit/svelte` 0.5.4 already leaves it out
  of the sortable defaults, and the spike showed that with it on, the DOM order diverges from Svelte's state mid-drag.
  **Verified in Phase 1**, with one fix: `DragDropProvider` starts with dnd-kit's default sensors and applies its
  `sensors`/`modifiers` props in an effect that runs after the sortables bound theirs, so Enter lifted. Every provider
  gets `manager={new DragDropManager({ sensors, modifiers })}` **and** the same `sensors`/`modifiers` props: the effect
  resets a given manager to dnd-kit's defaults when the props are missing, which hits headers registered later (a
  column shown after mount). The provider never destroys a manager it was given, so the grid destroys it on unmount.
  All three are pinned in `tests/contracts/dnd.test.ts`.
  **Accessibility (Phase 7 audit, replacing Phase 4's note):** `@dnd-kit/dom` 0.5.4's `Accessibility` plugin can't
  give React's result. It has a `debounce` option, but no container (it appends its instructions and live region to
  `document.body`), and it writes `aria-roledescription="draggable"`, `aria-grabbed` and an always-present
  `aria-pressed` on every handle. React hands dnd-kit `container: portal` and gets `useSortable`'s attributes. So the
  three drag contexts (headers, sidebar tree, group chips) leave that plugin out and use `features/dnd/
  dndAccessibility.ts` instead. `DndAnnouncer` is a `Plugin` that turns drag events into announcements.
  `DndLiveRegion.svelte` renders React's `HiddenText` (`DndDescribedBy-…`, `display: none`) and `LiveRegion`
  (`DndLiveRegion-…`, `role="status"`, `aria-live="assertive"`, `aria-atomic`) into the grid's portal. Each
  announcement shows as it is made, with no debounce. The sortables render React's attributes in their markup:
  `aria-describedby`; `aria-disabled`; `aria-roledescription` ("sortable column header", the chip's locale text, and
  `useSortable`'s default "sortable" on the sidebar grip, which also gets `role="button"` and `tabindex="0"`); and on
  `role="button"` handles, `aria-pressed="true"` only while dragged. They never get `aria-grabbed`.
  `DndAccessibility.test.ts` pins this, and the e2e records announcements from `DndLiveRegion-…`. The announcement and
  instruction texts are React's. Vue still has dnd-kit/dom's limits.
- **D15 — Row data** *(decided 2026-12-22, user)*: rows are held in `$state.raw` and reach TanStack and callbacks as the app's own
  objects; nothing deep-proxies or mutates them. The grid updates when `data` is a new array, as in React. In-place
  changes to a `$state` array are not picked up (Q3).
- **D16 — Drift check** *(decided)*: `scripts/check-core-drift.mjs` and `scripts/core-drift.json` are ported from Vue,
  with the substitution `@tanstack/react-table` → `@tanstack/svelte-table`, `react: "<the pin>"`, and CI checking out
  React at the pin.
- **D17 — Warnings say `[svelte-gridwise]`** *(decided)*, as Vue's say `[vue-gridwise]`.
- **D18 — Release early, publish only on a yes** *(revised 2026-12-24, user)*: the order changed to Step A (first npm
  release, 0.1.0, of what works on `master`), Step B (docs site), Step C (remaining features, hotkeys and accessibility
  first), then e2e, size budgets and the audit before 1.0.0. `"private": true` is removed for 0.1.0
  (`packageManifest.test.ts` pins the publishable manifest instead). The user runs the first publish by hand; no
  workflow publishes to npm until the user approves the automatic publish workflow after 0.1.0 is on npm. Unfinished
  props, column meta fields and ref methods stay declared in `types.ts` (React's surface) and warn once in development.
  *(Was: unpublishable until the user asks, publishing approved in Phase 6.)*
  *(2026-12-25, user: the hand publish of 0.1.0 never reached npm, and the user asked for release.yml to work as
  react-gridwise's does. It now publishes with `pnpm release`, provenance and GitHub releases once a Version Packages PR
  is merged and no changesets are left. As in React and Vue (user, 2026-12-25), the repo setting "Allow GitHub Actions to create and approve pull requests" is
  off: the release run fails at "create PR" and the Version Packages PR is opened from the owner's account, so its CI runs
  without an approval (a PR the bot opens has its `pull_request` run held at "action required"). It was on from 2026-12-25,
  when #28 was opened by the bot and a `workflow_dispatch` step started its CI; both were undone to match React and Vue.
  0.2.0 was the first version on npm. Merging a Version Packages PR is the publish and needs the user's yes. The
  `NPM_TOKEN` secret is the user's.)*
- **D19 — Size budgets** *(decided)*: measured, then proposed (brief). `size-limit`'s presets bundle with esbuild, which
  can't compile `.svelte`, so Phase 1 measures through a fixture app built by Vite with `@sveltejs/vite-plugin-svelte`
  (size-limit `file` preset on its output), and records the method here. **Method (Phase 1):** `size/build.mjs` runs one
  Vite build per entry (`size/entries/*.ts`) with `svelte` external (code splitting off until D34, which measures lazy
  chunks apart), and `size-limit` measures
  each output, brotli. A multi-entry build split shared code into chunks the `file` preset doesn't count.
  Same method, the runtime dependencies React's grid imports: React 63.89 kB, Svelte 83.82 kB (+19.9 kB):

  | Dependency | React | Svelte |
  | --- | --- | --- |
  | table | 23.98 kB | 25.95 kB |
  | virtual | 11.36 kB | 12.55 kB |
  | pacer | 4.47 kB | 3.81 kB |
  | hotkeys | 13.10 kB | 12.69 kB |
  | dnd | 16.43 kB | 33.92 kB |

  Almost all of the gap is dnd-kit's newer generation (Vue measured +17.4 kB for it). `.size-limit.json` held 200 kB
  placeholder limits until Phase 6 set budgets from the real grid (D50); the runtime-dependency line stays
  measurement only.
- **D20 — Toolchain versions forced by the adapters** *(Phase 1)*: SvelteKit 3 reads no `svelte.config.js` (its config
  is `sveltekit({...})` in `vite.config.ts`), replaces `$lib` with package.json subpath imports (`#lib`) and deprecates
  `alias` (the docs alias the library to `src` with Vite's `resolve.alias`). mdsvex 1 is a Vite plugin (`templates.default`
  replaces `layout`). `@sveltejs/package` 4 writes `dist/src` and `dist/types` (the export paths follow; entry names and
  conditions are as in D7) and needs Node ^24.22, so the root `engines` says `^24.22.0 || >=26.9.0`. Consumers are not
  affected. Vitest runs two projects: `client` (jsdom, `browser` condition) and `ssr` (node).
- **D21 — Hydration is checked against the server HTML** *(Phase 1)*: Svelte 5.63 repairs hydration mismatches
  silently, with no warning even in dev. `e2e/spikes/hydration.spec.ts` compares the prerendered HTML of `<main>` with
  the live DOM after hydration (comments, whitespace and dnd-kit's client-only attributes stripped). Phase 4 reuses it
  for every page with a grid.

- **D22 — React hook files keep their `.ts` path when the Svelte port needs no runes** *(Phase 2)*: copied modules
  import React's paths (`../../core/warnOnce`, `../selection/useRowSelection`, `../../features/hotkeys/useGridHotkeys`,
  `../persistence/views`, `../../features/i18n/LocaleProvider`), and an import of `./x` never resolves to
  `x.svelte.ts`. So such a file stays plain `.ts` and the importers stay byte-identical. Phase 2 holds each file's pure
  half as a recorded drift `patch` (the React hook cut off); the later phase that ports the hook adds it as a plain
  function (getters, attachments, `getContext` need no runes) or, if it needs runes, puts that part in a `.svelte.ts`
  sibling and records a one-line patch in each importer. `LocaleProvider.tsx` becomes `LocaleProvider.ts`.
- **D23 — Messages copied from React keep `[GridWise]`** *(Phase 2)*: React's pure modules warn with the neutral
  `[GridWise]` (`config.ts`), so the copies do too; only Svelte-written code uses `[svelte-gridwise]` (D17), as Vue's
  copies keep `[GridWise]` and its composables say `[vue-gridwise]`.
- **D24 — `headless.ts`, `publicTypes.ts` and their surface tests move to Phase 3** *(Phase 2)*: Phase 0 listed both
  files as byte-identical copies, but `headless.ts` exports `useDataGrid` (renamed `createDataGrid` by D1) and both
  re-export types from hook files. They land with the hooks, as do the hook tests `publicSurface`, `publicTypes`,
  `describeFilter`, `selection`, `selectionPerf`, `useGridConfig`, `useInfiniteRows` and `views`. Until then
  `tests/unit/entries.test.ts` pins the main entry's pure runtime exports by React's names.
- **D25 — React's icon components become one `Icon.svelte`** *(Phase 3)*: `components/Icons.tsx` is 25 function
  components in one file; a Svelte file holds one component, so `<IconChevronDown />` is `<Icon name="chevron-down" />`.
  Same paths and defaults (14px, 16-unit viewBox, 1.6 stroke, `aria-hidden`); other SVG attributes override them as
  React's props do. Internal: icons aren't exported.
- **D26 — The grid hands `@tanstack/svelte-table` raw containers** *(Phase 3)*: `createTable` 9.3.5 keeps its options
  in a deep `$state`, so a plain data array reaches TanStack, `getSubRows` and every callback as Svelte proxies of the
  app's rows. That breaks D15 and every identity lookup (tree fillers, server-group `Map`s, `===`), and copies on write.
  Svelte proxies only values whose prototype is `Object.prototype` or `Array.prototype`, so `createDataGrid` passes
  `data` and `columns` as `rawArray(...)` and `state` as `rawRecord(...)` (`core/raw.ts`, a shallow O(n) copy per
  change, which TanStack's own row build already costs). Pinned both ways in `tests/contracts/table.test.ts`. A thin
  wrapper on the official adapter (rule 10), not a swap.
- **D27 — How React's hooks become `.svelte.ts` functions** *(Phase 3)*: options are `MaybeGetter` (a getter or a plain
  object, `core/getter.ts`) read lazily, with one `$derived` per option so a getter that builds a new object each time
  doesn't rerun anything whose own input didn't change. React's `useState(initial from props)` is taken lazily on first
  read (reading options while the function runs would be a one-off read no later change reaches). Load effects
  (storage, first page, server groups) track only React's deps and `untrack` their bodies; none runs on the server
  (pinned in `tests/ssr/headless.test.ts`). Returned objects are stable: values are getters, methods never change
  identity (React rebuilt them each render). Internal hooks keep React's names; `useServerGroups` returns a box
  (`{ current }`), as Vue's returns a ref.
  Mutating actions are `handler`s (`core/getter.ts`, `untrack` around the body): a React handler never subscribes the
  component that calls it, while a Svelte action called from an `$effect` would track the state it reads and writes,
  and loop. Readers (`canMoveColumn`, `getPinSide`, `getAlign`, `selection.selectedRows`) read tracked, so a template
  that calls them stays current, as React's re-rendered value does. Values passed to TanStack (`columns`,
  `defaultColumn`) are cached in `$derived` so svelte-table's option sync on every state change keeps their identity
  (pinned in `tests/unit/createDataGridReactivity.svelte.test.ts`).
- **D28 — Phase 3 twin adjustments** *(Phase 3)*: `ReactQueryAdapter` replaces React's `wrapper` with
  `setQueryClientContext(client)` inside the `renderHook` callback (Svelte Query's context key is private; that call is
  what its provider does). `HeadlessHistory` ports its two headless tests now and the `ref undo state` block with
  `<DataGrid>` in Phase 4. `publicSurface`'s main-entry list is React's with `createDataGrid` for `useDataGrid` and the
  TanStack renderers (Q5); `DataGridThemeProvider` joins in Phase 4. `describeFilter` moves to Phase 4: the function
  lives in `FilterChips`. The tree column's cell gets the locale through a `getLocale` parameter of `createTreeColumn`
  until Phase 4's grid context replaces it.
- **D29 — Phase 4 group 1: the shell, header and body** *(Phase 4)*: the grid context is one object set once with
  getters (`components/GridContext.ts`, `useGridUi()`), its fields growing group by group as React's list does; inner
  components take `RowData` (only `DataGrid.svelte` is generic, as Vue's are). The virtualizers are read through
  `fromStore` getters (`useGridVirtualizer.svelte.ts`), options synced in `$effect.pre` on `get(store)`; the default
  `measureElement` is passed back explicitly because svelte-virtual merges options into the previous ones. React's
  `Overlays.tsx` is four components (`Center`, `Loading`, `Empty`, `ErrorState`); `windowHeaders` and the column drag
  helpers live in `.ts` siblings (`windowHeaders.ts`, `columnDrag.ts`), as a `.svelte` file exports components only.
  `CellErrorBoundary` keeps a rendered cell (no `{#key}` remount) and calls the boundary's `reset` only when a failed
  cell's `resetKey` changes, compared by value (a parent update can re-run the effect with the same key). `dir` is
  set through a spread: Svelte 5.63 follows a `dir` attribute with `el.dir = el.dir`, which writes `dir=""` when the
  prop is unset. React's header `SortableContext`s are the sortables' `group`/`accept` (D14). React tests column drag
  in e2e only; `ColumnDrag.test.ts` adds the jsdom part (Space lifts, Enter sorts, a locked column stays) and
  `Virtualization.test.ts` the grid-level store checks.
  The `bind:this` functions are `export function` declarations with written signatures, because svelte2tsx emits
  an unbound `TData_1` for `export const f: DataGridRef<TData>['f']`; `tests/types/DataGridRefExports.test.ts` pins
  each against its `DataGridRef` member.

- **D30 — Phase 4 group 2: sorting, resizing, pinning, fit, colours** *(Phase 4)*: `SortIndicator` and `ResizeHandle`
  follow React's markup; the handle stops every event (pointer, mouse, touch, click, double-click) so the header never
  sorts or starts a column drag. Its `pointerdown` stop is a native listener (an attachment), not `onpointerdown`:
  Svelte delegates that to the root, which runs after dnd-kit's pointer sensor on the header has started a column drag
  (`ColumnDrag.test.ts`). Until the header's filter and menu buttons arrive (groups 3/5), autosize's
  `firstElementChild.nextElementSibling` is the 6px handle rather than React's ~40px controls, so a real browser
  autosizes narrow columns a little narrower than React; it matches once those buttons render. `autosize` and `fitToWidth` run inside `untrack`: React calls them from handlers and
  one effect, and a tracked read of every column size would make the `fitColumns` effect re-run on the sizes it just
  wrote. That effect tracks React's deps only (`fitColumns`, `hydrated`, the visible leaf ids, the scroll element).
  `innerWidth` sits in `DataGrid.svelte`'s module script, as it sits in `DataGrid.tsx`. The ref gains `undo`, `redo`,
  `canUndo`, `canRedo`, `autosizeColumns` and `sizeColumnsToFit`; `canUndo`/`canRedo` read live state (Phase 0 note).
  React has no unit test for the indicator, the handle or pinned regions; `SortIndicator.test.ts`, `Resizing.test.ts`
  and `Pinning.test.ts` cover them in jsdom, and the real drag stays in e2e.

- **D31 — Phase 4 group 3: filters, popover, toolbar** *(Phase 4)*: `Popover.svelte` moves its element into the grid's
  portal element with the `portal` attachment (`components/Menu/portal.ts`, D9). Svelte removes a block's DOM by walking
  siblings from its first node to its last *before* attachments tear down, so a portalled element must be the only node
  of its own `{#if}` block: with a sibling, closing the popover removed the nodes between its old and new place (three of
  four headers, in a mutation that `Filters.test.ts` catches). The popover focuses on open and again in the next frame,
  as React's does. The header's filter button stops `pointerdown` and `keydown` with native listeners (`core/stopEvents.ts`,
  shared with the resize handle; delegated `on…` handlers run after dnd-kit's sensors, D30). Today only the
  `pointerdown` stop is observable (dnd-kit's keyboard sensor starts only from the header itself, and the header ignores
  keys from its children, as React's does); the `keydown` stop mirrors React for the grid key handling of group 16.
  `getFilterType` (`ColumnFilter.svelte`), `describeFilter` (`FilterChips.svelte`) and the editors' `inputClass` and
  props type (`shared.svelte`) are module-script exports, so the copied `describeFilter.test.ts` changes only its import
  (drift patch). React's inner `FloatingFilter` component is its own file, since a `.svelte` file holds one component.
  `GlobalSearch` and `FloatingFilter` keep React's reset: an `$effect.pre` on the committed value drops the typed text
  (and, for search, makes it the latest text, so a pending debounced commit can't overwrite a search set from outside).
  Deriving it by comparing the committed value with the one seen when typing started showed stale text when the filter
  was cleared back to that value (the review caught it; `Filters.test.ts` "inputs follow the committed filter").
  Set-filter loading is derived (`loadedFor !== options`), with the abort in the effect cleanup, and its options track
  only React's `useMemo` deps (the rest untracked), so ticking an open server list doesn't reload it. The operator
  selects write the applied operator back after a change (`resync`), as React's controlled select snaps back when an
  operator picked before any value leaves the filter empty (replaced 2026-12-27: see "Filter editor draft"). With `showToolbar={false}` the `toolbar` snippet gets a
  default toolbar that renders nothing (React passes `null`). The toolbar is built now with search, undo/redo and
  density so the search twins run; views (group 7), export (6), the shortcuts button and the shortcut hints in button
  titles (16) arrive with their features. The filter button now renders, so autosize's measured header controls match
  React's except the menu button (group 5).

- **D32 — Phase 4 group 4: row selection, banners, copy** *(Phase 4)*: React's `SelectionColumn.tsx` becomes a factory
  (`SelectionColumn.ts`) that renders `SelectAllCheckbox.svelte` and `RowCheckbox.svelte` with `renderComponent`, as
  `treeColumns.ts` does; `Checkbox.svelte` is its own file because group rows (group 9) use it too. The checkbox is
  controlled like React's: after `onChange` it writes the live `checked`/`indeterminate` back to the element, so a click
  the grid rejects doesn't stay ticked (no `preventDefault`, Vue's lesson); `indeterminate` is set by an attachment, as
  it is a DOM property only. Its `mousedown`/`click` stops stay delegated: the handlers they keep out (the cell's range
  start, the row's click selection) are delegated too, and Svelte's delegation honours `stopPropagation`.
  `copySelection` takes no arguments (React's ref wraps its callback the same way), so it works as a click handler, and
  reads the table untracked at call time. The banners derive from one value (`selectionBanner`). Range by drag and
  Shift+click and row-click selection were ported with the body in group 1 and are tested here; Shift+arrows and the
  Mod+C/Mod+A shortcuts arrive with keyboard navigation (group 16), and e2e twins (grid.spec's range copy) with Phase 6.
- **D33 — Phase 4 group 5: menus, sidebar, external controls** *(Phase 4)*: React's `Menu.tsx` is split into
  `Menu.svelte`, `MenuList.svelte` and `menu.ts` (the `MenuEntry` type and `onMenuKeyDown`, so the two components don't
  import each other). `MenuEntry.icon` is an icon name for `Icon.svelte` (D25), not a node; the type stays internal.
  `MenuList` keeps React's `aria-label` on its `role="none"` wrapper (a svelte-check warning, ignored for parity), and
  its buttons hold no template whitespace, so an item's `textContent` is its label as in React. React's
  `useHeaderMenuItems` is a plain function (`headerMenuItems.ts`) of the grid context. React mounts the header and
  cell menus only while open; here they stay mounted with `open` / a nullable `target`, because a portalled popover must
  be alone in its block (D31), and they build their entries only while open: a closed menu builds no entries, though each
  header still mounts its (idle) menu and popover. `getContextMenuItems` runs untracked, so an app callback may write its
  own state (React calls it during render), and menu items are keyed by position and id, so two items with one id both
  render (React warns and renders both).
  `formatHotkey` uses `getFormatForDisplay()` from `@tanstack/svelte-hotkeys` (the provider's platform and keyboard
  layout, React's `useFormatForDisplay`); toolbar title hints stay with hotkeys (group 16), since a server render can't
  know the platform and the titles would hydrate differently on a Mac. The cell menu's Export CSV / Excel items join
  with export (group 6). The ContextMenu / Shift+F10 listener and `isGridTarget` are React's, on the scroll element.
  React's `SidebarTree.tsx` (an item and a level component in one file) becomes `SidebarTree.svelte`,
  `SidebarTreeLevel.svelte` and `SidebarTreeItem.svelte`; each item is a `createSortable` with the grip as its handle
  and the row as its element, in group `sidebar:<parent>`, as Vue's 0.5-generation port does. The visibility box is
  controlled like the selection checkbox (D32). The panel shown (`chosenTab`) reads `sidebar.defaultTab` once, as
  React's `useState` does. The row-groups section (group 9) and the Views panel's content (group 7) join with their
  groups; until then the Views tab shows its title and an empty panel.

- **D34 — Phase 4 group 6: export** *(Phase 4)*: `ExportMenu.svelte` is React's, inside the toolbar, so the menu
  (and Mod+E, group 16) needs the toolbar, as in React. Its format and scope read their first value once, as React's
  `useState` does. `exportData` reads the columns, rows, selection, config and `getRowId` untracked when it is called
  (React's callback sees its last render), then awaits `fetchAllForExport` outside that snapshot, so progress updates
  and Cancel work while it runs. The Excel writer stays a lazy `import()`. React has no component tests of the export
  menu or `exportData` beyond the grouping, pinned-row and editing twins (groups 8, 9, 13); `Export.test.ts` covers
  them here. The toolbar's 'shows each control' twin and the export-shortcut twin wait for the shortcuts button and
  hotkeys (group 16). Size (D19): the measured build no longer inlines lazy imports, which had added the Excel writer
  (21 kB) to the eager bundle; the entry plus the chunks it imports statically (`eager-*`, e.g. `exportModel`) is
  "DataGrid (all features)", and the lazy chunks get their own line.

- **D35 — Phase 4 group 7: persistence and views** *(Phase 4)*: `ViewsPanel.svelte` is React's, rendered by the sidebar's
  Views tab and by the toolbar's Views popover (`viewsEnabled`: `storage`, built-in `views` or the Views tab, as React).
  `ref.views` is React's `liveViews`: getters on the grid's live views, and actions that commit at once. Svelte's
  state is already synchronous, but `@tanstack/svelte-table` takes new state in an `$effect.pre`, so without a flush an
  `exportData` or `scrollToRow` right after `apply` saw the old rows (whole-branch review); each action runs in
  `flushSync`, except inside an app's own effect, where Svelte forbids flushing and that effect's batch commits it
  (`Export.test.ts` 'applying a view commits at once…'). The grid's own `useViews` actions run untracked (`handler`,
  D27), so an app `$effect` that saves a view does not loop (`ViewsTracking.svelte.test.ts`). The rename field saves on
  blur a microtask later, and only if the panel is still mounted and still renaming: Svelte removes a closing panel's
  DOM before its teardown runs, and Chrome blurs the focused field as it goes, which React's root listener never sees
  (`Views.test.ts` 'a blur fired while the panel is removed…'; the real-Chrome case is a Phase 6 e2e). The default
  view applies from an `$effect` once the layout has hydrated, re-running until it applies, as React's effect does. React tests persistence only
  through unit tests (twinned in Phase 3) and the `ref.views` twins; `Persistence.test.ts` and `Views.test.ts` pin the
  component wiring here, including a config as `@gridwise/react` stores it (schema 1) loading unchanged.
- **D36 — Phase 4 group 8: editing, paste, fill** *(Phase 4)*: the grid's keyboard layer arrives here instead of group 16,
  because React starts and ends edits through navigation hotkeys (Enter, F2, Backspace, Escape) and runs clear, fill down
  and undo through action hotkeys. `useGridHotkeys` returns two attachments (`root` for actions, `body` for navigation)
  built on `createHotkeysAttachment`, so two grids on a page never answer each other; `run` still filters by target
  (this grid's detail panels, drag handles). Group 16 keeps the shortcuts dialog, `openShortcuts`, hint titles and the
  per-action twins. `CellEditor.svelte` defers its `focusout` commit a microtask and checks it is still mounted, because
  Svelte removes the DOM before teardowns run and Chrome blurs a removed input (the virtualizer scrolling a row away
  must not commit). The editor's `onkeydown` stops propagation: it is delegated, so this only reaches the grid's
  document-level hotkeys, which skip stopped events, never a library listener. `useFillHandle`'s derived reads the
  focused cell, selection and row model itself, because `editing.getRangeContext()` is untracked. A checkbox editor
  re-syncs `checked` a microtask after a rejected click (Vue's lesson; never `preventDefault`). Twins of React tests that
  rely on React's async `act` draining effects wrap `act` with one `setTimeout(0)`. `expandAll`/`collapseAll` arrive
  early because the editing twins call them; detail panels join them in group 11.
- **D37 — Phase 4 group 9: row grouping** *(Phase 4)*: `GroupRow.svelte` renders through `Row.svelte`'s `children`
  snippet; React's inner `GroupCells` function is `GroupCells.svelte`, with its label written flush so `textContent`
  (what Copy reads on a group row) matches React's. `GroupChip.svelte` is its own component, as in Vue, because
  `createSortable` needs its own setup; the chips get their own `DragDropProvider` built with a manager that carries the
  sensors and plugins (CLAUDE.md), and the panel's `createDroppable` registers with the header context it renders in.
  `GroupStatusRow` loads the next page from an `$effect` keyed on the node and its status, the load itself untracked.
  `RowGroupsSection` drops React's explicit `role="region"` on its named `<section>`: the role is implicit, and Svelte's
  checker fails on the redundant one. `FooterTotals` sits at the end of the scroll area; pinned bottom rows join that
  sticky stack with group 13. A header dropped on the panel only reaches `onHeaderDrop` through a real drag, so that path
  and chip drags by pointer and keyboard are tested in `grouping.spec` (Phase 6).
- **D38 — Phase 4 group 10: tree data** *(Phase 4)*: the tree column and model arrived in Phase 3; this group adds the
  twins and writes `TreeCell.svelte` flush, because Svelte keeps the whitespace of formatted markup and the cell's
  `textContent` (what Copy and the twins read) read ` Documents ` instead of React's `Documents`. `TreeCell` keeps
  taking the locale through a `getLocale` parameter instead of the grid context React reads: the column factory is also
  used by `createDataGrid` alone, where an app renders cells in its own markup and there is no grid context. React's
  component tests don't render `renderLabel`, `showChildCount`, `column.header`, `isOpenByDefault`,
  `excludeChildrenWhenFiltering`, `selectDescendants: false` or the tree column's indentation (on screen and in
  exports), so `TreeDataUi.test.ts` checks each reaches the grid.
- **D39 — Phase 4 group 11: master-detail** *(Phase 4)*: React's `useMasterDetail.tsx` helpers are copied as they are
  into `useMasterDetail.ts` (no runes); its inner `ExpandToggle` and `DetailHeader` components are `.svelte` files.
  `DetailRow.svelte` renders through `Row.svelte`'s `detail` snippet and catches a throwing `renderDetail` snippet with
  `CellErrorBoundary`. `VirtualBody` keeps one `Row` per item and only switches its `detail` snippet, as React keeps one
  keyed `Row`: an `{#if}` with two `Row`s re-created the row on every open and close, dropping the focused cell (and
  with it keyboard focus) out of the grid. The panel's width follows the scroll element through a `ResizeObserver`,
  because `clientWidth` isn't reactive and React re-reads it on every body render. The expand column is added from a boolean derived (`renderDetail` set, no `treeData`) rather
  than from the props directly: inline props are new on every parent update, and rebuilding the system columns
  re-created every cell (the checkbox column's isRowSelectable perf twin caught it). The panel's click, mousedown and
  double-click stops are delegated in Svelte, so they stop the row's own delegated handlers, which is all React's stop
  reaches there too; keys are never stopped (hotkeys are scoped per grid, D36). A popup an app portals out of the
  panel can't send keys through it in the DOM, so the panel's "target outside the panel" check only guards popups that
  live inside it (`MasterDetail.test.ts` keeps React's assertion).

- **D40 — Phase 4 group 12: row drag** *(Phase 4)*: React's `useRowDrag` becomes `useRowDrag.svelte.ts` (getters in,
  cached in one `$derived` so per-row loops read the arguments once, and getters out); `DragColumn.ts` builds the grip
  column with `renderComponent` of `DragHandle.svelte` and `DragHeader.svelte`, and `RowDragPreview.svelte` portals into
  the grid's portal element as the menus do. The window `keydown`/`pointerdown`/`focusin` listeners are added and
  removed where the state changes, not in an effect: a key pressed straight after Space must already belong to the
  drag (React's effect runs before the next event; Vue's watcher is `sync` for the same reason). Turning `rowDrag` off
  while a row is lifted drops the lift, as Vue does, or the listeners keep swallowing keys (React keeps them until the
  next key); a pointer drag ends too, with its mouse listeners. What each visible row reads (its markers and grip) comes
  from primitive deriveds and a stable `isDroppable`, and the virtualizer is read lazily (its store emits on every
  scroll), so scrolling or a column change doesn't re-run every row (`tests/unit/useRowDrag.svelte.test.ts`). Edge auto-scroll and the grabbing cursor stay in effects keyed on "a pointer drag is running", with
  teardown on unmount. React's twins don't pin refocus after a drop or Escape, Tab ending a lift, other keys waiting,
  outside keys during a pointer drag, the pointer guards (own row, own children, `canDropRow`, release position),
  keyboard scrolling, edge auto-scroll, grouping, or teardown mid-drag; `RowDragUi.test.ts` checks each.

- **D41 — Phase 4 group 13: pinned rows** *(Phase 4)*: `PinnedRows.svelte` renders React's core-only table with
  `createTable` from `@tanstack/svelte-table`, its `data` and `columns` passed through `rawArray` getters (D26), so an
  app's `$state` array is followed one level deep, as Vue watches it. Cells render through `FlexRender` when the column
  has a `cell`, else `formatValue`, as React does, and are written flush because Svelte keeps markup whitespace and a
  row's text must read as React's. The top block wraps the header and the top rows, and the bottom block wraps the bottom
  rows and the totals, as in React, both direct children of the scroll element, where `useStickyStacks` measures them
  (`:scope >`, so a nested grid's blocks in a detail panel don't count). React tests the stacks only in e2e;
  `tests/unit/useStickyStacks.svelte.test.ts` stubs the heights. `PinnedRowsUi.test.ts` checks updates from the app,
  row indexes, column visibility and alignment, system columns, paging and editing.

- **D42 — Phase 4 group 14: pagination and infinite scroll** *(Phase 4)*: `Pager.svelte` is React's pager bar, with its
  chevrons as a snippet. A page change scrolls to the top and keeps keyboard focus on the new page's first row only when
  the grid had focus: React reads that during render, before the old rows leave the DOM, so the Svelte port reads it in
  an `$effect.pre` and acts in an `$effect`. `ref.setPagination` forwards to `grid.pagination`, as React does. The
  pagination and infinite-loading logic itself came with `createDataGrid` in Phase 3; this group's twins
  (`Pagination.test.ts` 25, `InfiniteCursor.test.ts` 2, the paged Mod+D fill test, `loadMoreThreshold`) cover it.
  `PaginationUi.test.ts` adds `onScrollEnd`, a page size missing from the options, the empty range, the scroll reset,
  the focus rule when focus is elsewhere and when the focused row is past the new page's end (which pins the `$effect.pre`), the chevrons' direction classes and `ref.scrollToRow`.

- **D43 — Step A: the 0.1.0 release and its unfinished list** *(Step A, 2026-12-24)*: what the README calls
  "Available now" was settled by tests, not by FEATURE_PARITY alone: four read-only audits re-checked every row that
  wasn't ☑, rows a test covers were ticked, and the props, column meta and editor members that worked without a test of
  their own got one (`PublicProps.test.ts`, `entryExports.test.ts`; each mutated in its source line and seen to fail).
  The typed names that do nothing yet live in one list, `src/core/comingSoon.ts` (`ComingSoonEntry` ties each name to
  `DataGridProps`, `GridColumnMeta` or `DataGridRef`): `toolbarControls.shortcuts`, `hotkeys.bindings.help` and the
  ref's `openShortcuts`, which `DataGrid.svelte` now exports as a warn-only stub (calling the typed method threw before).
  Using one warns once in development, `[svelte-gridwise] "x" is coming soon and has no effect yet.`; `types.ts` is
  unchanged. `DataGridThemeProvider` (a component, not yet exported) and `bind:config` aren't names an app can use, so
  they are in the README's Coming soon list only. `readme.test.ts` keeps the README's lists in step with the unfinished
  list, its links absolute (it is the npm page) and its Svelte minimum equal to the peer range; `test:pack` builds and
  prerenders the README's examples in a fresh SvelteKit app. Development warnings now check `DEV` from `esm-env`
  (a new dependency, by the Svelte team and already installed with Svelte), which apps' bundlers resolve through export
  conditions; React's `process.env` read is `undefined` in a browser, so it also warned in production builds
  (`warnOnceProduction.test.ts`; `warnOnce.ts` patch in `core-drift.json`). `publishConfig.access: public` and a
  `prepublishOnly` build make a hand `npm publish` public and fresh; `pnpm release` (build, then `changeset publish`)
  stays the way to publish.

- **D44 — Step B: the docs site's structure** *(Step B, 2026-12-24)*: the site has React's 46 pages at React's slugs,
  titles, sections and order (React `apps/docs/src/nav.ts` at `aed373c`; `apps/docs/tests/nav.test.ts` writes the list
  out). Page titles are React's format, `<Title> — GridWise Svelte Data Grid`, and the overview's is the site title,
  `GridWise — the fast, flexible Svelte data grid` (Step B had `<Title> · GridWise for Svelte` with no reason given;
  Phase 6's `seo.spec` twin moved them to React's, as Vue's are). Each page's head is React's `seo-pages` head:
  description (its nav `description`, else its opening prose by React's `describePage`, in `scripts/describe-page.ts`,
  passed to the layout as `__PAGE_DESCRIPTIONS__`), canonical, Open Graph and Twitter tags. adapter-static writes the
  fallback `404.html` with no head of its own, so `vite.config.ts` wraps the adapter to add React's noindex tag, and
  the layout adds none on an error page (one tag, not two). A link to `<slug>.html` is cleaned to `/<slug>` in
  `app.html`, before SvelteKit's router reads the URL (React's `main.tsx`).
  - **Statuses.** Each page is `ready` or `soon` in `apps/docs/src/featureStatus.ts`. `featureStatus.test.ts` keeps
    them in step with the README's "Available now"/"Coming soon" lists and the library's unfinished list
    (`src/core/comingSoon.ts`, D43): a soon page only for something the README lists as coming, every coming item on a
    soon page or a ready page that says it is coming, and no unfinished name (or `bind:config`) on a ready page outside
    a `<Soon>` block. It scans the `.svx` sources and, for the overview, its
    `src/components/{landing,overview}/` files; a self-test proves the scanner finds a stray name. Since Step C group
    16 (2026-12-25) no page is soon (`/hotkeys` was the last); unfinished parts of ready pages are `<Soon>` callouts
    (none since `bind:config` landed, Q1; Theming's left with group 15) and `Soon` badges in the props and ref tables
    (`src/lib/apiSoon.ts`, none today). The soon list stays, read through `statusesFor`, which `featureStatus.test.ts` checks with a sample.
  - **Coming-soon pages** render `src/lib/ComingSoon.svelte`: React's intro, `<meta name="robots" content="noindex">`,
    no entry in `sitemap.xml`, a link to React's page labelled "See it in the React docs", and never a fake demo. The
    sidebar badges them `Soon` (`site-shell.spec`).
  - **Spike pages** (`/spikes/*`, Phase 1) leave the public site: `src/routes/spikes/+layout.ts` prerenders them only
    when `VITE_DOCS_SPIKES=1`. The e2e web server builds the public site (no flag, `DOCS_BASE=/svelte-gridwise`) into
    `build-public` and a second build with the flag at the root, so the spike specs keep running and
    `site-shell.spec` checks the public build answers `/spikes/*` with a 404.
  - **The crawl.** `e2e/site.spec.ts` serves `build-public` under `/svelte-gridwise` the way GitHub Pages does
    (`apps/docs/scripts/server.mjs`: unknown paths 404) and loads every page: a 200, no console or page errors, every
    internal link resolving under the base path, axe (WCAG 2.0/2.1 A and AA) in light and dark, and the first ten
    pages again at 390px with the nav collapsed. A link written without `href()` misses the base and fails it. Examples
    on a dark page are `visibility: hidden` until the page has its colour mode (the prerendered HTML is light), and a
    no-JS reader gets the light page.
  - **API tables** are generated from `types.ts` by React's `scripts/generate-api.ts`, which imports `typescript5`
    (`npm:typescript@5.9.3`, as React) because TypeScript 7 has no JS compiler API. `src/generated/api.json` is
    committed (CI typechecks before it builds) and `generateApi.test.ts` fails on a stale file.
  - **Examples.** `Example.svelte` shows a live example and its own source; `files={['RatingEditor']}` adds components
    that example needs in its Code tab (a Svelte editor or stateful panel is its own file where React defines it inside
    the example: `RatingEditor`, `CustomerDetail`, `EditPanel`). `examples.test.ts` checks every example is shown on a
    page and no page names a missing one. React's `InfiniteReactQuery` is `InfiniteSvelteQuery` (as Vue's
    `InfiniteVueQuery`, D1), with the `QueryClientProvider` in the root layout. Since Step C group 15 every example runs in
    `ExampleFrame` (React's: `DataGridThemeProvider` with the site's grid theme preset and colour mode, and a `dir`
    wrapper), picked in `ExampleSettings` (header from 2xl, menu below) as in React; examples no longer pass
    `colorMode` themselves. Two mechanics differ: the stored preset (`docs:theme`) is read after mount, not while
    rendering (React's site is not prerendered), so app.html marks a page with another stored preset and its examples
    stay hidden until they take it, as on a dark page; and the overview's `LiveMarket` and `StyledShowcase`, outside
    React's frame, sit in a plain hiding wrapper with the site's mode, so the RTL toggle doesn't reach them, as in React. The site's RTL toggle sets `dir` on the frame's wrapper, not the
    grid's `dir` prop, so it mirrors the layout only: arrow keys and resize direction follow the prop, exactly as on
    React's site (`DocsSettings.tsx`); kept for parity.
    The Theming page's "For the whole app" adds a sentence React's lacks: the grid's own props win, the nearest provider
    replaces an outer one, and the site's examples sit in one. `ToolbarControls`,
    `ExternalControls`, `TourCustom` and the playground's generated code have React's shortcuts button again since
    Step C group 16.
  - **Code blocks** keep React's shiki themes with `colorReplacements` for contrast (D45), and lose shiki's
    `<pre tabindex="0">`: the scrolling box around a code block or a table is the one tab stop.
  - **Overview.** Its sections keep React's `src/components/{landing,overview}/` paths so `market.ts` and
    `overview.css` are drift-checked copies. The comparison table drops React's MUI X column (a React-only grid)
    rather than add an unverified Svelte competitor; AG Grid Community and TanStack keep React's 2026-12-11 facts. The
    bento's sizes are this package's own; the hero pill announces 0.1.0; the frameworks list shows four. The header's
    framework switcher (`src/lib/site/FrameworkSwitcher.svelte`, React's, in the header from md and in the menu) came
    with Phase 6's `frameworks.spec`; patches adding Svelte to the other sites' switchers go to the user. The live
    npm/GitHub counts in `RepoLinks` came with Phase 6's `header.spec` (read on mount, since the pages are
    prerendered; no former package name to add, as in Vue); specs that fail on console errors answer those requests
    offline (`mockRepoStats`).
  - **Prose.** Pages keep React's headings; snippets are rewritten in Svelte (`bind:this` for ref calls, snippets for
    render props). React's package history (the `@gridwise/react` rename, "removed in 1.0") and its "Advanced · Phase 2"
    badges are left out, and Filtering's "Before 0.6" note is worded as React's history; "Next.js and SSR" is "SvelteKit and SSR"; Versioning, Contributing and
    Performance describe this package and repo (no headless benchmark yet). The changelog page compiles
    `packages/datagrid/CHANGELOG.md` with mdsvex. The Hotkeys table adds a row React's lacks, "Open or close a detail
    panel, group or tree row | Alt+Enter" (`toggleExpand` is a default binding in both grids; React's table leaves it
    out), its "Move focus" row adds Mod+Home (first cell) and Mod+End (last cell), which React's `navigate` handles but
    its table leaves out, and writes help as "? (Shift+/)", the binding's own spelling.

- **D45 — Step B: ARIA fixes the docs crawl found** *(Step B, 2026-12-24; D44 is the site structure, Task 11)*:
  `e2e/site.spec.ts` runs axe (WCAG 2.0/2.1 A and AA) over every docs page in light and dark, where React's a11y spec
  scans only grids that have finished loading. Three of React's structures fail it, and differ here on purpose: the
  empty, loading and error overlays (`Center.svelte`, `ErrorState.svelte`) sit inside the grid element, whose children
  must be rows, so each is wrapped in a `role="row"` > `role="gridcell"` (the `sticky start-0` moves to the row,
  `classNames.overlay` stays on the status); the default skeleton block is `aria-hidden` instead of `aria-busy` (the
  grid element is already `aria-busy` while it fetches, and an `aria-busy` child is one the grid may not contain); and
  the sidebar's column tree levels are plain `<ul>`s, not `role="group"`, so their `<li>` items sit in lists.
  `AxeStructure.test.ts` (Svelte-only) runs axe-core's structural rules over each in jsdom. The docs' code blocks swap
  github-light's `#e36209` for `#b54708` (as Vue's do) and github-dark's comment `#6a737d` for `#959da5` (3.0:1 →
  5.3:1 on `#24292e`).
- **D46 — Step C group 16: the shortcuts dialog** *(Step C, 2026-12-25)*: `ShortcutsDialog.svelte` keeps React's markup,
  ARIA (`role="dialog"`, `aria-modal`, `aria-labelledby`, no `tabindex`: focus goes to the close button) and rows.
  Two mechanics differ. Its keys go through a native listener on the dialog (Escape, the Tab trap and
  `stopPropagation`): Svelte's `onkeydown` is delegated to the app root, after the grid's hotkeys (attached to the grid
  root, an ancestor of the portal) have seen the key, so React's stop would come too late. Focus moves in from an
  `$effect` (now and again next frame, CLAUDE.md) and back to the opener in its cleanup: an attachment on the dialog
  ran before the portal attachment moved the overlay, and the move blurred what it had focused. The rows are an
  unkeyed `{#each}` (React keys by label; Svelte throws on a duplicate key, which a locale with empty labels would
  give). `openShortcuts` commits at once, as `views` does. With the dialog, `toolbarControls.shortcuts`,
  `hotkeys.bindings.help` and `openShortcuts` leave the unfinished list (D43), which is now empty: the module, its
  types and its warning stay, `warnComingSoonProps` and the docs' `soonMembers` take the list as a parameter, and
  their tests run on injected entries. The README's Coming soon list names the keyboard and accessibility pass (with
  the Hotkeys page, still `soon` until its docs land) in place of the dialog, which moves to Available now; the
  Hotkeys page landed later in the group, and the item left the list.
- **D47 — Step C group 15: `DataGridThemeProvider`** *(Step C, 2026-12-25)*: `theme/ThemeProvider.svelte`, exported as
  `DataGridThemeProvider` (D6), takes React's `theme`, `colorMode`, `density` and a required `children` snippet (React's
  `children: ReactNode` is required too); no props type or `setDataGridTheme()` is exported. It sets the context
  (`setThemeContext` in `theme/ThemeProvider.ts`) once, as an object of getters over its props, so grids follow a
  provider whose props change without re-creating anything. React's semantics are kept where a Svelte port could
  drift: the getters return `undefined` for empty values (React leaves those keys out); the nearest provider replaces
  an outer one with no merging (a React context value); the grid's own `theme`/`colorMode` props win; the provider's
  `density` is the density a grid starts with (since 2026-12-30, see the end of this file). The context is
  set while the component initialises, so the server renders the provider's theme on the root (`ssr/theming.test.ts`,
  and `test:pack`'s SvelteKit page prerenders a provider-themed grid); the browser comparison of server HTML with the
  hydrated DOM (D21) covers it since the docs examples use it: `/spikes/hydration`'s grid sits in the docs'
  `ExampleFrame`, and `hydration.spec` checks the server HTML carries the provider's theme. The stylesheet's `dark:` variant can't
  be seen in `dist/styles.css` (no grid class uses `dark:`, as in React), so `stylesheet.test.ts` compiles the source
  stylesheet with Tailwind and asks for a `dark:` utility.
- **D48 — Step C group 15: the locale and right-to-left** *(Step C, 2026-12-25)*: there is no separate locale context.
  React's `LocaleProvider`/`useLocale` are internal (1.0 stopped exporting them, `publicTypes.test.ts`) and only its
  filter editors read `useLocale()`, inside the grid; every Svelte component reads the merged locale from the grid
  context (`useGridUi().grid.locale`, a `$derived(mergeLocale(locale))` in `createDataGrid`), which already reacts to a
  new `locale` prop. `LocaleProvider.ts` keeps only `mergeLocale` (D22's path). The group panel's chip instructions
  are written by dnd-kit's `Accessibility` plugin once, into a hidden element (React's `@dnd-kit/core` re-renders
  them): the plugin gets a getter, and an effect rewrites the element the chips' `aria-describedby` names when the
  locale changes. RTL is React's: `navigate` swaps ←/→ (and Shift+←/→) but not the tree and group expand/collapse
  keys, Home/End stay first/last column, the pinned regions use logical `start-0`/`end-0`, and TanStack's
  `columnResizeDirection` flips the drag. Tested in `I18n.test.ts`, `Rtl.test.ts`, `ssr/i18n.test.ts` and
  `e2e/grid.spec.ts`. Locale keys React never renders stay unrendered: `toggleSidebar` (the deprecated toolbar
  toggle), `apply`, `reset`, `alignment` and `edit`.
- **D49 — Phase 6: a group chip or column isn't announced as over its own place right after the lift** *(Phase 6,
  2026-12-25; updated by the Phase 7 audit)*: `@dnd-kit/dom` fires a chip's `dragover` onto itself in the same tick as
  `dragstart`. A live region shows only the last text written before the next update, so "Row group X moved to
  position n of m" (where it already was) replaced "Picked up row group X." before a screen reader could read it. The
  grouping e2e found it. React's `@dnd-kit/core` sets the two in separate renders, so its live region shows both.
  `GroupPanel` returns no announcement for that first self-over, so the lift is heard. Once the chip has been over
  another chip or outside the panel, coming back is announced (`e2e/grouping.spec.ts` 'a chip dragged out of the panel
  and back…'). The cost is React's redundant "moved to" its own position. The column headers (`HeaderDndContext`) had
  the same loss ("Column X is over X." replaced "Picked up column X.") and take the same fix. The 500 ms debounce of
  move and over announcements that dnd-kit/dom's own plugin added is gone with that plugin (D14): announcements are
  immediate, as React's are (`DndAccessibility.test.ts` 'a move over another column is announced at once'). Tested in
  `I18n.test.ts`, `ColumnDrag.test.ts`, `e2e/grouping.spec.ts` and `e2e/grid.spec.ts`.

- **D50 — Phase 6: size budgets, the bench, the reproduction template** *(Phase 6, 2026-12-25)*:
  - **Budgets** follow React's rule ("raise only by the measured amount, rounded up to the next whole kB, plus 1 kB";
    React's plans, Vue D-G5): measured 2026-12-25 with D19's method, DataGrid 152.72 kB → **154 kB** (1.28 kB, 0.8%
    headroom), Excel writer (lazy) 21.01 kB → **23 kB** (1.99 kB), headless 53.48 kB → **55 kB** (1.52 kB, 2.8%),
    styles 3.98 kB → **4.5 kB**, React's own limit for the same stylesheet (0.52 kB). For comparison, the same day:
    React 127.52/128 (0.48 kB), 45.00/46 (1.0 kB), 4.13/4.5 kB (0.37 kB); Vue 150.07/154 (3.93 kB), 45.11/46
    (0.89 kB), 3.99/4 kB (0.01 kB). The tight margins are the point: a budget catches the next feature's cost, and
    raising one is a recorded decision. Runtime dependencies (83.82 kB) stay measurement only (200 kB): they are
    counted inside the grid's line already. The headless entry is 8.5 kB over React's (Vue's is React's size);
    where those bytes go isn't measured yet, so the budget records the size, not a target.
  - **Bench:** React's `packages/datagrid/bench/run.ts` is copied (drift `patch`: the package name in its comment),
    as Vue did. It times pure modules only (filters, CSV/TSV, aggregations, column moves, config validation on 100k
    rows), none of them framework code, so there is nothing to adapt to `createDataGrid`; runes would only add the
    framework's overhead to numbers React budgets without it. Runs with `tsx` (dev dependency), `pnpm --filter
    @gridwise/svelte bench`, in CI after `size` as in React's `ci.yml`, with React's budgets unchanged.
  - **`examples/repro-template`** is React's template as Vite + Svelte 5 (React's is Vite + React; SvelteKit would add
    routing and a config for no gain in a bug report): `src/App.svelte` with React's columns and rows, `src/main.ts`
    mounting it with the stylesheet, `svelte-check` (with `@sveltejs/ts-content-mapper`, as TypeScript 7 needs) as
    its `check` script, which CI runs after `pnpm build` (React's `tsc --noEmit` step; not named `typecheck`, so
    `pnpm typecheck` doesn't run it before the library is built). It is `private` and in Changesets' `ignore`, as in
    React, so `changeset publish` and versioning skip it. The bug template, the needs-repro comment (now React's text
    byte for byte), CONTRIBUTING and the docs' Contributing page point at it; `tests/unit/repoWiring.test.ts` pins
    that wiring.
  - **CHANGELOG:** `.changeset/config.json` is React's (`@changesets/changelog-github` with this repo), so
    `packages/datagrid/CHANGELOG.md` gets the same PR, commit and author links React's has.

- **D51 — Phase 7: sortables don't slide aside while dragging; the group chip a chip is over shows a ring** *(Phase 7
  audit M3, 2026-12-25)*: React's `useSortable` with a sorting strategy (`rectSortingStrategy` for the group chips,
  `horizontalListSortingStrategy` for each run of sibling headers, `verticalListSortingStrategy` in the sidebar tree)
  translates the other items so the dragged one's future place opens up, and drops on the item under it. The port
  can't do that with `@dnd-kit/dom` 0.5.4 without the plugin D14 keeps off. Its `OptimisticSortingPlugin` moves the
  DOM nodes Svelte owns (Vue's lesson). Doing the strategy by hand (a `transform` per item from the rects at drag
  start) fails on the library: a droppable's shape is measured with `new DOMRectangle(element)`, which follows CSS
  transforms (only `ignoreTransforms` or a projected transform undo them; `Droppable` passes neither), and
  `SortableKeyboardPlugin` re-measures the current rects on every key. So an item that slid aside takes its drop
  target with it: the target under the pointer changes, the items slide back, and the target flips again. React
  avoids that because `@dnd-kit/core` measures droppables without transforms (`getTransformAgnosticClientRect`), and
  `@dnd-kit/dom` has no such option for droppables. So the order changes on drop, as D14 says, and the drop target
  is marked instead. Headers use React's own marker: React's `HeaderCell` paints the accent bar and the hover colour
  on the target, `over`, besides sliding. The sidebar tree uses React's `ring-1 ring-dg-accent`, painted on `isOver`
  in React as well. The group chips use `ring-2 ring-dg-accent`, which React doesn't have, because React marks
  nothing on a chip except by sliding. That ring is the one class difference `markupParity.test.ts` allows
  (`features/grouping/GroupPanel.tsx`, whose chip is `GroupChip.svelte`). The drop result and the announcements are React's (`e2e/grouping.spec.ts`).

- **D52 — Phase 7: views wait for their stored list before saving, also when `storage` comes after mount** *(Phase 7
  audit, 2026-12-25)*: React's `useViews` starts `loaded` as `useRef(!storage)`. A grid mounted without storage and
  given one later is therefore "loaded" before its load runs, and a view saved meanwhile writes the in-memory list over
  the stored one (an async adapter leaves that window open). The port's `loaded` starts false and only the load sets
  it, so writes wait for the stored list. Matching React here would mean losing the user's stored views, so the
  difference stays. The config's `hydrated` flag, which has no such cost, now matches React: it is fixed at its first
  read (React's `useState(!storage)`), so storage added later loads without reporting "not hydrated"
  (`useGridConfig.test.ts` 'storage added after mount loads, and hydrated stays true…').

- **D53 — Phase 8: the README has react-gridwise's structure, with this repo's own pictures** *(Phase 8, user,
  2026-12-25)*: the README (also the npm page) has React's and Angular's header block and sections, in their order.
  The Svelte-only parts stay, as subsections of the closest section: "Coming soon" under Features (the tests that tie
  it to the unfinished list now read it there), and "From React to Svelte", "Known limits" and "Other GridWise
  packages" under Documentation, as Vue's README keeps its "Coming from `@gridwise/react`". The pictures are
  screenshots of this repo's docs site (`scripts/readme-assets.mjs`, in Playwright's Docker image), never React's.
  React's hero and tour are animated GIFs; these are stills, because a recorder isn't part of the toolchain here.
  Every Svelte block in the README is type-checked against the packed package by `test:pack` (`readme-example`
  blocks also prerender; the Svelte Query block, which needs a client above it, is `readme-check`, type-checked
  only), and `readme.test.ts` pins the sections, the header block and the pictures.

- **D54 — The README has exactly react-gridwise's headings; the Svelte-only subsections moved to the docs site**
  *(user, 2026-12-26; supersedes D53's Svelte-only subsections)*: the npm page must match the React, Vue and Angular
  ones, so the README's heading list equals React's, with no subsection of its own, and each section follows React's
  paragraph for paragraph (Angular's adaptations where a framework needs one: a family sentence naming the other
  packages, a Snippets bullet like Angular's Templates, an SSR bullet like its `ng add`). Nothing was dropped: "From
  React to Svelte" is the "Coming from React" section on Versioning & Upgrading (moved there from Getting Started on
  2026-12-27, so that the four Getting Started pages have the same sections); "Known limits" became "Differences from
  React" on Versioning & Upgrading (D51), and its browser-test coverage paragraph moved to CONTRIBUTING.md's Testing
  section, since it is for contributors; "Other GridWise packages" is the family sentence the intro already had;
  "Coming soon" is the Versioning page's "Features still coming" (React has no such list, being complete). The guards
  moved with it: `featureStatus.test.ts` ties that page's list to the unfinished list (`comingSoon.ts`) and the soon
  statuses, the coming-soon page body links it, and `readme.test.ts` fails if the README names an unfinished name, says
  "coming soon", or has any heading React's doesn't.

- **D55 — 1.0.0: the API is stable** *(Phase 9, 2026-12-26)*: released after Phases 6–8 closed every library row of
  the parity inventory and the user approved the Phase 7 audit. The changeset is `major` with no breaking change from
  0.3.2: nothing is removed or renamed. React's 1.0 removed the names its 0.6 had deprecated; this port has no such
  0.x rename. Its only `@deprecated` name, `toolbarControls.sidebarToggle`, is React's own 4.6 deprecation, still in
  React 4.x's API, so it stays until the next major, as there. What changed in the docs: the Versioning page opens with
  React's post-1.0 promise ("Since 1.0, only a major release breaks anything") and its deprecation policy (until the
  next major, not "at least one minor"), follows React's section order, and gains "Upgrading to 1.0" (nothing to do),
  keeping "Differences from React" and "Features still coming"; the changelog page's intro, the README status note
  ("stable", as React's and Angular's), SECURITY.md (a 1.x table; the sibling repos still show their 0.x tables),
  CONTRIBUTING.md and `.changeset/README.md` (`major` for breaking changes), the landing badge ("1.0 is stable", to
  the changelog, as Vue's at its 1.0), the bug form's and repro template's version examples, and CLAUDE.md rule 14 and
  its Changesets line. The historical records (earlier D entries, plans, the audit, CHANGELOG) stay as written.
  Tests: `readme.test.ts` ('1.0.0 (Phase 9, D55)'), `apps/docs/tests/stableRelease.test.ts`.

## Phase 1 spike results (2026-12-22)

All eight spikes pass. Every row's evidence ran in CI's form (unit three times, e2e `--repeat-each=3` in the Playwright
Docker image), and each has a mutation that the test catches.

| Spike | Result | Evidence |
| --- | --- | --- |
| S1 Virtualizer: 10k rows virtualize and update | Pass. Derive `getVirtualItems()`; `setOptions` (count and scroll element) in an untracked effect (D13) | `tests/contracts/virtualizer.test.ts` (7), `e2e/spikes/virtualizer.spec.ts` (3) |
| S2 dnd-kit: column drag by mouse and keyboard | Pass, with the `manager` fix (D14). 6 px threshold, Space lifts and Enter doesn't, axis lock, sibling-only drops, announcements, Escape cancels | `tests/contracts/dnd.test.ts` (7), `e2e/spikes/column-dnd.spec.ts` (9) |
| S3 Hotkeys: isolated per grid | Pass. Two grids, a nested grid, a detail panel, exact modifiers, inputs ignored, cleanup, same-target conflicts, display strings (D11) | `tests/contracts/hotkeys.test.ts` (13) |
| S4 Pacer: React's timelines | Pass. Same core; debounce, leading/trailing throttle, cancel on unmount (D12) | `tests/contracts/pacer.test.ts` (4) |
| S5 SSR: renders on the server, hydrates | Pass. No DOM read on the server; server HTML equals the hydrated DOM (D21) | `tests/ssr/ssr.test.ts` (5), `e2e/spikes/hydration.spec.ts` (2) |
| S6 Cell error boundary | Pass on the client; server needs `transformError` (D10) | `tests/contracts/boundary.test.ts` (4) |
| S7 Packed package in a new app | Pass. The tarball installs, type-checks with `skipLibCheck: false`, builds and prerenders in a fresh Vite app and a fresh SvelteKit app; `TData` is inferred | `pnpm --filter @gridwise/svelte test:pack` |
| S8 Size method | Pass. Method and numbers in D19 | `pnpm --filter @gridwise/svelte size` |

Carried into Phase 4: dnd-kit's client-only ARIA in server HTML (D14), cell errors during SSR (D10).


## Phase 0 questions (answered 2026-12-22: the user approved every recommendation)

- **Q1 — `bind:config`.** **Decided: yes.** React has `config` + `onConfigChange`; Vue added `v-model:config`. Chosen: make `config`
  `$bindable()`, so `<DataGrid bind:config />` works, while `config` + `onConfigChange` behave exactly as in React.
  **Implemented 2026-12-25.** `DataGrid.svelte` declares `let { config = $bindable(), config: controlledConfig, ...props } = $props()`
  and hands the grid a wrapped `onConfigChange` that writes `config = next`, then calls the app's. The grid shows
  `controlledConfig`: the same prop destructured a second time and never written, which Svelte 5.63 compiles to a
  plain read of the props object (`$$props.config`, no `prop()` signal of its own). A component can't tell whether it is bound, and without `bind:` Svelte keeps a write to
  a bindable prop as a local override (deep-proxied), so writing `config` and showing it would have shown changes an
  app passing `config` without `bind:` never applied: React's 'controlled config' twin in `PublicProps.test.ts` failed
  that way. Unbound, the write goes nowhere the grid reads; bound, it reaches the app's variable and comes back as
  `controlledConfig`. So the binding changes exactly when `onConfigChange` fires (sort, filters, columns, density,
  views, undo/redo, `setConfig`, a stored config loading), with the same object, before the app's callback runs; an
  app's write is applied like a controlled `config` and reports nothing; writing back what the grid gave never loops
  (both in `$state.raw` and in a deep `$state`); an unset binding leaves the grid on `initialConfig`/storage until the
  first change fills it. An app's own write of the bound value is shown but, as with React's controlled `config`, not
  saved to `storage` and not an undo step (`setConfig` through `bind:this` is). **`mount()` with a `$state` props
  object binds:** Svelte's `prop()` gives a `$bindable` prop a setter when the props object is a `$state` proxy
  (`svelte/src/internal/client/reactivity/props.js`), so `mount(DataGrid, { target, props: $state({ config, onConfigChange }) })`
  writes the grid's `config = next` into the app's props object, and `$$props.config` then reads that write: the grid
  shows changes the app never accepted, unlike React's controlled `config`. A component can't detect this; it is how
  Svelte treats every bindable prop of every component mounted that way, so it is documented (Config Persistence page,
  changeset), not worked around. A plain props object passed to `mount()` has no setter and keeps React's controlled
  behaviour. The component only: `createDataGrid` takes `config`/`onConfigChange` as React's hook does.
  Tests: `tests/components/BindConfig.test.ts` ('sorting from a header updates the bound config', 'the bound value is
  the config onConfigChange receives, once per change', 'ref changes, undo and redo update the bound config too',
  'writing the bound config applies it like a controlled config', 'a bound config starts the grid on its layout',
  'an app writing back the config it received (…) fires onConfigChange once per change and never loops' ×2, 'a stored
  config loads into the bound config', 'changes to a bound config are saved to storage', 'with an unset bound config
  the grid starts from initialConfig, and the first change fills the binding', 'the app's own writes are shown but
  neither saved to storage nor undoable, as React's controlled config', 'config without bind:' › 'shows only what the
  app applies, as in React: a refused change is not shown, an applied one is'), `tests/components/BindConfigMount.test.ts`
  ('a $state props object binds config: …', 'a plain props object keeps config controlled: …'),
  `tests/ssr/bindConfig.test.ts` (2) and `tests/types/svelteProps.test.ts` ('config is bindable, and its bound type is
  the config prop type (Q1)'; svelte-check compiles `bind:config` in `fixtures/BindConfigHost.svelte`). `types.ts` is
  unchanged. Docs: Config Persistence's "Two-way binding" section and `BindConfig` example.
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

## Shared logic in `@gridwise/core` (2026-12-26)

- **The framework-free modules moved to `@gridwise/core`**, which the React, Vue, Svelte and Angular packages depend on, so a fix is made once. Their tests moved too. The public API, the types and the built CSS are unchanged. What moved and why is in [`core-gridwise`](https://github.com/normanaranez/core-gridwise/blob/master/docs/DECISIONS.md).
- **`types.ts` stays here.** Core has its own copy of the framework-free types; `coreTypes` checks that the two are identical.
- **Files typed with TanStack Table stay here** (`core/columns.ts`, `core/features.ts`, `features/grouping/toggleGroup.ts`, …): the adapters pin `@tanstack/table-core` to different exact versions.
- **The drift check covers only files still copied from React.** The pinned React commit didn't move; the regenerated patches add the changed imports.
- **`core/warnOnce.ts`, `features/persistence/config.ts` and `isViewModified` moved a release later.** Core 0.1.0 also warned in production browser builds, where this package is silent (D43). Core 0.1.1 is silent there too, so the copies and the `esm-env` dependency are gone. One difference: on a server, a warning now depends on `NODE_ENV` when the app runs, not on how it was built.
- **`markupParity.test.ts` allows two more differences:** words of the English locale and the tree column's id, which the check had read as classes and whose files are now in core.
- **`write-excel-file` is now core's dependency**, still loaded on the first Excel export (`@gridwise/core/export-excel`).

## Fixes shared by the four grids (user, 2026-12-26)

- **A pending layout save is flushed on unmount.** The pacer cancels pending calls by default, so a change made in the last 300 ms was lost. The config save passes `onUnmount: (d) => d.flush()`; the other debounced calls (filters, search, sizing callbacks) still cancel.
- **`components/ownElement.ts` finds a grid's own rows.** A grid nested in a detail panel is inside the outer grid's scroll element and may use the same row ids, so a plain `querySelector` could return its rows.
- **The detail panel's row number is `Row`'s `aria-rowindex`**, and a header dropped on the group panel is announced as "on the group-by panel".

## Renaming columns (user, 2026-12-26)

- **Users rename a column from the header menu or with `F2`, only with `columnRenaming`.** It is off by default, so existing grids don't change. There is no double-click: a click on a header already sorts.
- **The title is layout: `config.columnLabels`**, so storage, saved views and undo work without more code. The column's id never changes. `getLabel` returns the new title, so menus, filters, exports and announcements use it.
- **The rules are in `@gridwise/core`** (`setColumnLabel`, `mergeConfig`): a saved layout without `columnLabels` restores the original titles, and doesn't keep the current ones.
- **A header that is the app's own component can't be renamed** unless `meta.renamable` is `true`, because the title replaces its content.
- **`RenameInput.svelte` takes focus after `tick()`**: the closing menu gives focus back to its button first, which would blur the text box and end the rename.
- **The size limit for all features moved from 154 kB to 156 kB** (measured 154.37 kB, rounded up, plus 1 kB).

## Dates, copying and accents (user, 2026-12-26)

- **The logic is in `@gridwise/core` 0.3.0** (its D16–D19): local dates in copies, CSV and Excel; copying follows `meta.exportValue`; `min` and `max` of dates.
- **The three searches ignore accents** (quick search, set filter list, column list) through core's `toSearchText`. Column text filters still tell accents apart, because servers copy their semantics.
- **The tree column's `exportValue` is marked `exportOnly`**, so a copied name doesn't get the indentation that exports have.

## Continuing a series (user, 2026-12-26)

- **`fillHandle` takes `'series'`**; `true` still copies, so nothing changes on upgrade. The rules are in `@gridwise/core` 0.4.0 (its D20).
- **`Mod+D` always copies**, as in Excel.
- **The size limits stay** (measured 155.44 of 156 kB, headless 54.97 of 55 kB).

## Ready-made languages (user, 2026-12-27)

- **`de`, `fr`, `es`, `ja` and `ar` are re-exported from `@gridwise/core` 0.5.0** (its D21), next to `en`, from the main and headless entries.
- **The texts for dragging columns are locale strings.** They were hard-coded in English; the English wording is the same.
- **The headless size is measured for `createDataGrid` alone**, as React and Vue measure theirs (54.5 kB; the limit stays 55 kB). It bundled every export of the entry, which now includes five languages that only apps importing them load (about 2 kB each).
- **The sidebar's pin menu is at most 96 px wide.** Its German, French and Spanish texts left one or two letters of each column's name.

## Selection summary (user, 2026-12-27)

- **`showSelectionSummary` is off by default**, so nothing changes on upgrade. What counts and how it is worded are in `@gridwise/core` 0.6.0 (its D22).
- **It isn't a live region** (`aria-live="off"` inside the status bar): it changes with every cell a range grows by, which a screen reader would read out each time. The text can still be read by moving to it.
- **The size limit for all features moved from 156 kB to 158 kB** (measured 156.01 kB, rounded up, plus 1 kB).
- **`SelectionSummary.svelte` is on the markup check's list of allowed differences**: React's component is newer than the pinned commit.

## Filter editor draft (user, 2026-12-27)

From the approved design for two-condition filters in `core-gridwise` (step 1).

- **The filter editor keeps a draft.** The grid stores only finished filters, so a condition chosen before its value was lost: the menu jumped back to the default one, as React's did. `ColumnFilter` now holds what the user entered and sends the grid only a changed filter. The draft goes when the filter changes from elsewhere, when the popup closes and when its sidebar section is collapsed.
- **Sidebar filter sections no longer follow the filter both ways.** A section opens when its column gets a filter; after that only the user closes it. Before, emptying the value closed the section in the middle of an edit.
- **`resync` is gone**, and with it the rule from phase 7 that the menu shows the operator the grid applies. The two tests in `Filters.test.ts` that expected the menu to jump back now expect the chosen operator to stay.

## Two conditions in one filter (user, 2026-12-27)

- **`filterConditions` is 1 by default**, so nothing changes on upgrade. The format, matching and texts are in `@gridwise/core` 0.7.0 (its D23), and the design is in its `docs/superpowers/specs`.
- **The option only controls what the editor offers.** A filter that already has `more` is always applied, described and editable; otherwise a saved view could filter by something nobody can see.
- **A column with its own `filterFn` isn't offered a second condition** when the grid filters, because the function doesn't know `more`. With server filtering and tree data the function isn't used.
- **An offered block nobody has touched has no "Remove condition"**: there is nothing to remove.
- **The popup is placed again when its size changes**, because the editor grows while it is open.
- **While it is open, the popup keeps its side of the header as long as it fits there**, so typing in a filter list doesn't make it jump.
- **Text still waiting in the floating filter is dropped when a filter with several conditions arrives**, because it would erase the other conditions.
- **The headless size limit moved from 55 kB to 57 kB** (measured 55.003 kB, rounded up, plus 1 kB); the limit for all features stays 158 kB (measured 157.71 kB).

## Date presets (user, 2026-12-27)

- **`dateFilterPresets` offers today's three by default**, so nothing changes on upgrade, and a server never gets a preset it doesn't know. The presets, the menu's order and the texts are in `@gridwise/core` 0.9.0 (its D25).
- **The option only controls what the editor offers.** A preset in use always filters, shows in the chip and is in the menu.
- **Chips and the floating row show a date only for conditions that use one**, and a date typed in the floating row replaces a preset. The editor keeps the date when a preset is picked from the menu, so that going back doesn't lose it.
- **The size limits stay** (measured 157.82 of 158 kB).

## Export options (user, 2026-12-27)

- **`exportDefaults` applies to every export, so the toolbar, the cell menu and `exportData` write the same kind of file.** Its `format` and `scope` only preselect the export menu: "Export CSV" always writes a CSV. Merging, picking columns, the CSV format and the sheet name are in `@gridwise/core` 0.10.0 (its D26).
- **The export menu has no new choices.** An app that wants them offers its own buttons.
- **The menu's rows are worked out, not stored:** what the user picked, else the default, else the usual ones, as long as the menu offers it. So a default of "selected" does nothing while no row is selected.
- **After "select all" across pages, the selected rows are fetched with `fetchAllForExport`,** minus the unticked ones and those `isRowSelectable` rejects. Not with server grouping or tree data: unticking a group excludes only its loaded rows, so its other rows would end up in the file. Without that function only the loaded rows can be written, as the docs say.
- **Size limit 158 → 160 kB:** the full bundle is 158.21 kB (rounded up, plus 1 kB).

## React's fixes of 2026-12-30 (user, 2026-12-30)

- **`./headless` exports `isColumnFilterValue`, `isFilterEmpty`, `toDayKey` and `toText` as functions.** They were types only, as in React before its #99.
- **The provider's `density` is the density a grid starts with.** The grid's own `initialConfig`, a saved layout and the user's choice win. React does the same since its #99, so the earlier decision to leave it without effect is gone.
- **Already right here:** Space on a focused header leaves the row selection alone, and the "select all" box keeps its mixed mark. React needed fixes for both; `components/HeaderAndSelectAll` pins them.
- **The React pin moved** the same day, see the next section.

## The React pin moved to 4.16.0 (user, 2026-12-30)

- **The port follows React at `c33b8fa` (4.16.0)**, before that `aed373c` (4.7.1). Every change to React's library source between the two was compared with this repo. Its features and fixes had been ported as React released them, so no behaviour was missing.
- **Every React test has a twin.** None was missing.
- **`markupParity.test.ts` allows fewer differences:** the classes of `RenameInput`, `SelectionSummary` and `ColumnFilter` are in the recording now, and the English texts and the tree column's id are no longer in React's source.
- **`pnpm check:twins` keeps it that way** (user, 2026-12-30): CI fails when a React test has no twin. It parses the tests with `typescript5` (TypeScript 5.9), because TypeScript 7 has no parser API for scripts. It compares titles, not assertions, and counts a skipped test as missing.
