# Phase 1 — scaffold and spikes

Spec: [`../specs/2026-12-22-svelte-port-design.md`](../specs/2026-12-22-svelte-port-design.md) (§4 layout, §5 tooling,
§6.1 package, §10 docs, §11 testing). Phase table: [`2026-12-22-svelte-port-phases.md`](2026-12-22-svelte-port-phases.md).
Branch `feat/phase-1-scaffold`, stacked on `docs/phase-0-audit-design` until that PR is merged.

## Global constraints

- React `aed373c` decides behaviour; `../react-gridwise` and `../vue-gridwise` are read-only.
- Versions as checked on npm on 2026-12-22 (below). `@playwright/test` stays `1.65.2` to match the Docker image tag
  (npm has 1.66.1; the React and Vue repos pin 1.65.2).
- No library features yet: `DataGrid.svelte` is a placeholder. Spike code that stays is a test; throwaway pages are
  deleted.
- Spike tests go in `packages/datagrid/tests/contracts/` (jsdom), `tests/ssr/` (node) or `e2e/spikes/` (Chromium in
  Docker). A spike that fails is reported, not loosened.
- `packages/datagrid/package.json` is `"private": true` (D18). No npm publish step in `release.yml`.

Versions: svelte 5.63.0 · @sveltejs/kit 3.6.0 · @sveltejs/package 4.0.1 · @sveltejs/vite-plugin-svelte 7.4.0 ·
adapter-static 4.0.2 · svelte-check 4.8.2 · mdsvex 1.2.0 · vite 8.4.5 · vitest 5.1.2 · @testing-library/svelte 5.4.2 ·
jsdom 31.3.0 · tailwindcss/@tailwindcss/cli 4.3.5 · @tanstack/svelte-table 9.3.5 · svelte-virtual 3.14.4 ·
svelte-pacer 0.2.0 · svelte-hotkeys 1.1.0 · svelte-query 6.4.12 · @dnd-kit/* 0.5.4 (exact) · write-excel-file 4.1.21 ·
typescript 7.1.2 · oxlint 1.99.0 · size-limit 14.3.0 · @changesets/cli 3.2.0 · shiki 4.8.1 · publint 0.3.25.

## Tasks

### Task 1 — Monorepo root
Files: `package.json` (React's scripts + `check:drift`), `pnpm-workspace.yaml` (`packages/*`, `apps/*`, `examples/*`;
`permissions` deny `skills` for `@tanstack/svelte-table` and `@tanstack/svelte-hotkeys`), `tsconfig.base.json` (Vue's
minus the JSX keys), `.changeset/{config.json,README.md}` (repo `normanaranez/svelte-gridwise`, ignore `docs`,
`repro-template`), `.oxlintrc.json`, `playwright.config.ts` (Vue's; webServer builds and previews the docs), community
files (`CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `.github/ISSUE_TEMPLATE/*`, `PULL_REQUEST_TEMPLATE.md`,
`FUNDING.yml`, `labels.yml`) adapted from Vue.
Expected: `pnpm install` succeeds; `pnpm lint` runs.

### Task 2 — Package skeleton
Files: `packages/datagrid/{package.json,svelte.config.js,vite.config.ts,tsconfig.json}`, `src/{index.ts,headless.ts,
svelteQuery.svelte.ts,DataGrid.svelte,styles.css}`, `tests/setup.ts`, `tests/unit/packageManifest.test.ts`.
Test first: `packageManifest.test.ts` pins `"private": true`, the exports map of spec §6.1 (types/svelte/default per
entry, `./styles.css`, `./package.json`), the `svelte` peer `^5.40.0`, the optional `@tanstack/svelte-query` peer, and
the exact `0.5.4` dnd-kit pins.
Build: `svelte-package -i src -o dist` then `tailwindcss -i src/styles.css -o dist/styles.css --minify`; `publint`.
Expected: test red before the manifest exists, green after; `pnpm build` writes `dist/index.js`, `dist/index.d.ts`,
`dist/DataGrid.svelte`, `dist/styles.css`; `svelte-check` 0 errors.

### Task 3 — CI
Files: `.github/workflows/{ci.yml,docs.yml,labels.yml,needs-repro.yml,release.yml}`. `ci.yml`: install, lint,
typecheck, build, test, (size and drift are added when their scripts exist: size in this phase, drift in Phase 2), e2e
job in `mcr.microsoft.com/playwright:v1.65.2-noble`. `docs.yml`: build with `DOCS_BASE=/svelte-gridwise`, deploy Pages.
`release.yml`: changesets version PR only — no publish script (D18).
Expected: YAML parses (`node -e` with a YAML parser, or `actionlint` if present).

### Task 4 — Docs shell (D3)
Files: `apps/docs/{package.json,svelte.config.js,vite.config.ts,tsconfig.json}`, `src/app.html`, `src/nav.ts` (one
section, one page for now), `src/routes/{+layout.ts,+layout.svelte,+page.svelte,+error.svelte}`,
`src/routes/[slug]/` is not used: one real route `src/routes/getting-started/+page.svx`, `src/lib/Example.svelte`,
`src/examples/BasicGrid.svelte`, `src/routes/sitemap.xml/+server.ts`.
`e2e/spikes/docs-shell.spec.ts`: `/getting-started` returns 200 with `text/html` and no trailing-slash redirect; the
example's grid placeholder and its source are on the page; `/sitemap.xml` lists the page; an unknown path serves the 404
page.
Expected: `vite build` writes `build/getting-started.html`, `build/404.html`, `build/sitemap.xml`; spec green in Docker.

### Task 5 — S1 virtualizer (`tests/contracts/virtualizer.test.ts` + `e2e/spikes/virtualizer.spec.ts`)
Fixture component: `createVirtualizer` over 10 000 rows in a fixed-height scroller, rows from
`$virtualizer.getVirtualItems()`, `setOptions` on `count` change from an effect reading the store with `get()`.
jsdom: with a mocked element rect, fewer than 100 rows render; replacing `data` (new array, new count) changes the
rendered text; changing `count` does not loop (effect run count bounded).
Chromium: scrolling to the end renders row 9 999 and not row 0.

### Task 6 — S2 dnd-kit (`e2e/spikes/column-dnd.spec.ts`; jsdom can't measure layout)
Fixture page (throwaway route `src/routes/__spikes/dnd/+page.svelte`, removed at the end of the phase and kept only as an
e2e fixture under `e2e/fixtures` if needed): three headers in a `DragDropProvider` with `createSortable`, a
`PointerSensor` activation of `distance: 6`, `KeyboardSensor` with Space lifting (Enter not lifting), a horizontal axis
modifier, sibling-only drop (group `level`), plugins without `OptimisticSortingPlugin`, order from state on `dragend`.
Assertions: a 4 px move does not drag; a 20 px move reorders; Space, ArrowRight, Space reorders; Enter does not lift;
vertical movement doesn't change order; a header from another group doesn't reorder; with
`OptimisticSortingPlugin` on, record whether the DOM order diverges from Svelte's state (finding for D14).

### Task 7 — S3 hotkeys (`tests/contracts/hotkeys.test.ts`)
Two fixture grids (`createHotkeysAttachment` per grid with the grid-target check) and one grid inside another's detail
panel. Assertions: a key on grid A's cell fires only A's handler; a key inside the nested grid fires only the inner one;
`Mod+Z` with both Ctrl and Meta fires nothing (exact modifiers); keys in an `<input>` are ignored (`ignoreInputs`);
`Shift+/` matches; unmount removes the listener; `conflictBehavior: 'allow'` gives no `console.warn`;
`formatForDisplay('Mod+Shift+Z')` output recorded against core 0.47's (React).

### Task 8 — S4 pacer (`tests/contracts/pacer.test.ts`)
Fake timers. `createThrottler(fn, { wait: 16, leading: true, trailing: true })`: first call immediate, a burst ends
with one trailing call. `createDebouncer(fn, { wait: 300 })` and `200`: only the last call runs, after the wait. Unmount
cancels pending calls.

### Task 9 — S5 SSR (`tests/ssr/ssr.test.ts`, `// @vitest-environment node`)
`render` from `svelte/server` on a fixture using `createTable` and `FlexRender` with a `renderSnippet` cell: HTML
contains the cell text; no access to `window`, `document`, `localStorage` or `fetch` (they are undefined in node; the
render must not throw). Hydration: client `hydrate` of the server HTML in jsdom logs no hydration mismatch warning.

### Task 10 — S6 boundary (`tests/contracts/boundary.test.ts`)
A table whose second column's `renderComponent` throws, each cell wrapped in `<svelte:boundary onerror>` with a
`failed` snippet. Assertions: the fallback renders in the throwing cells, sibling cells render, `onerror` receives the
error.

### Task 11 — S7 packed package (`tests/unit/packedPackage.test.ts`, node, opt-in via `PACK_TEST=1`, run in CI)
`pnpm pack` the built library, create a temp Vite + Svelte app and a SvelteKit app that install the tarball (with
`private` lifted in the tarball copy only), run `svelte-check` with `skipLibCheck: false`, `vite build`, and assert the
built HTML/JS contains the placeholder grid. A generic `TData` placeholder prop is inferred (type test file in the app).

### Task 12 — S8 size
`packages/datagrid/size/fixture` (Vite + `@sveltejs/vite-plugin-svelte` build of an app importing the entries);
`size-limit` `file` preset on its output; record numbers for the runtime dependencies (table, virtual, pacer, hotkeys,
dnd-kit) and the method in D19.

### Task 13 — Report
`docs/DECISIONS.md` gets a "Phase 1 spike results" table (spike, result, evidence); `FEATURE_PARITY.md` site and tooling
rows that are now done are ticked only where a test covers them; `CLAUDE.md` commands confirmed; lessons added.

## Review focus

- Exports map: the `svelte` condition resolves in Vite, SvelteKit and `svelte-check`; types resolve without `paths`.
- SSR: nothing in `src/` touches the DOM at module scope.
- The virtualizer effect can't loop when `count` and `scrollElement` change together.
- dnd-kit: sensors and modifiers are configured the way Phase 4 will reuse them, not only enough to pass.
