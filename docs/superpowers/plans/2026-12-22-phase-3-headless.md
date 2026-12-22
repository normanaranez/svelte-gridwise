# Phase 3 — headless

Spec: [`../specs/2026-12-22-svelte-port-design.md`](../specs/2026-12-22-svelte-port-design.md). Phase plan:
[`2026-12-22-svelte-port-phases.md`](2026-12-22-svelte-port-phases.md). Branch `feat/phase-3-headless`.

**Goal:** all of the grid's logic without markup, as `createDataGrid` (D1), with every data mode, config and views,
selection, grouping (client and server), tree data, editing and history, pagination, and the Svelte Query adapter
(`createGridInfiniteQuery`). React's hook tests pass with import-only patches.

## Global constraints

- React `aed373c` decides behaviour; Vue's composables show how a non-React port solved it.
- Internal hooks keep React's names (`useRowSelection`, `useGridConfig`, …): they are not public, and the twins then
  change only their import lines. Only the public `useDataGrid`/`useGridInfiniteQuery` are renamed (D1).
- A hook that needs runes lives in a `.svelte.ts` sibling of React's file and re-exports the pure half, so a twin test
  imports one module (`…/useRowSelection.svelte`); copied modules keep importing the `.ts` half (D22).
- Inputs are getters or plain objects (`MaybeGetter`, read lazily); outputs expose state as getters, methods stable.
  Rows are never proxied (`$state.raw`, D15). No `$effect` where `$derived` or a handler does.
- SSR: no fetch, no storage, no timers while rendering on the server.
- Twins: same file and test names, React's assertions. `renderHook` runs the function once, so options that a
  `rerender` must reach go through a getter (CLAUDE.md, testing standards); that is the only body change allowed.

## Tasks

1. `core/getter.ts` (`MaybeGetter`, `read`) — tiny, tested through its users.
2. `useRowSelection.svelte.ts` + twin `selection.test.ts` (import patch).
3. `views.svelte.ts` (`useViews`) + twin `views.test.ts`.
4. `useGridConfig.svelte.ts` + twin `useGridConfig.test.ts`.
5. `useInfiniteRows.svelte.ts` + twin `useInfiniteRows.test.ts`.
6. `useTreeData.svelte.ts` (`useTreeModel`, `useTreeColumns`).
7. `useServerGroups.svelte.ts`.
8. `useCellEditing.svelte.ts`.
9. `core/useDataGrid.svelte.ts` (`createDataGrid`), then `headless.ts`, `publicTypes.ts`, `index.ts`; twins
   `describeFilter`, `selectionPerf`, `publicSurface`, `publicTypes`, `HeadlessHistory` (headless block), SSR
   "no fetch, no storage" for `createDataGrid`.
10. `svelteQuery.svelte.ts` (`createGridInfiniteQuery`) + twin `ReactQueryAdapter` → `SvelteQueryAdapter`.
11. Drift manifest entries for every twin and patched file; parity rows; DECISIONS; CLAUDE.md.

Moved to Phase 4 (UI, body group): `useGridVirtualizer` and `useStickyStacks` — DOM hooks the headless entry doesn't
export (React's `publicSurface` test pins `useGridVirtualizer` as absent from it).

## Review focus

- Every React hook behaviour has a Svelte counterpart: compare effects (fetch timing, aborts, storage writes,
  debounce) one by one, not just the tests.
- No `$effect` loops; no reads of the store or state that subscribe where React reads a ref.
- `createDataGrid` with a getter and with a plain object; a getter that returns a new object every read doesn't rerun
  fetches or reset state.
- SSR: nothing fetches, reads storage or starts a timer on the server.
