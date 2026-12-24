# svelte-gridwise — phase plan

Spec: [`../specs/2026-12-22-svelte-port-design.md`](../specs/2026-12-22-svelte-port-design.md). One phase per session,
on its own branch off `master`, ending with a stop for the user's review. Each phase gets its own detailed plan
(`YYYY-MM-DD-phase-N-<topic>.md`: tasks with files, interfaces, failing tests first, Global Constraints, Review Focus)
written at its start, and a git-ignored ledger in `.superpowers/sdd/<plan>/progress.md` for rulings
(`Ruling: <what> — <why> — <cost if wrong>`).

## Order from 2026-12-24 (user): release early, then docs, then the rest

This replaces the order below (and in `svelte-gridwise-port-prompt.md`); finished work stays, and full parity is still
the goal. Phases 0–3 and Phase 4 groups 1–14 are merged. One step per session, each ending with a stop for the user's
review. The standing approval to merge finished work covers neither an npm publish nor making the docs site public.

| Step | Branch | Scope | Done when |
| --- | --- | --- | --- |
| A | `chore/release-0.1.0` | First npm release, `@gridwise/svelte` 0.1.0, of what works on `master`: parity rows corrected from tests; "Available now" / "Coming soon" lists; a development warning for every unfinished prop, column meta field and ref method (one typed list); README rewritten as the npm page; `"private"` removed; a 0.1.0 changeset | The user approves the version, changelog, packed files and both lists; the user publishes by hand; the registry package passes the quick start in a fresh SvelteKit app; the publish workflow is proposed and merged only on the user's yes |
| B | `feat/docs-site` | The complete docs site before any new grid feature: header, footer, sidebar, search, table of contents, theme toggle, framework switcher, landing, overview, playground, API pages, mobile layout, SEO; all 46 pages at React's slugs and order; full pages with live examples for what is available, Coming soon pages (noindex, out of the sitemap, linking React's page labelled as React) for the rest; statuses in `apps/docs/src/featureStatus.ts`, tested against the README lists and the library's unfinished list; "Soon" badges; spike pages moved out of the public site | Builds with no broken links or console errors; axe passes light and dark; the user approves before deploy |
| C | `feat/phase-4-<group>` | Remaining features: hotkeys and accessibility (group 16) first, then group 15 (theming, i18n, RTL) and any other open group in the existing order | Per group: tests pass, the Coming soon page is replaced by a full page with working examples, the status is ready, its names leave the unfinished list, README updated, changeset added; then a release is offered and waits for the user's yes |
| — | — | Then Phase 6 (e2e, size budgets) and Phase 7 (independent audit) | Before 1.0.0 |

**Global constraints (every phase)**
- React `aed373c` decides behaviour; `react-gridwise` and `vue-gridwise` are never modified.
- Tests first; never delete, skip or loosen a test to get green; flaky means broken (run new async tests 3×).
- A finished phase (full check green) is committed, pushed, opened as a PR and squash-merged (user, 2026-12-22); any
  other commit, push, merge, tag, release or publish needs the user's yes. No Claude attribution.
- `FEATURE_PARITY.md` is kept true; every deliberate difference goes into `DECISIONS.md`.
- Anything blocked is marked ⛔ with the reason, and work moves on to what isn't.

| Phase | Branch | Scope | Done when |
| --- | --- | --- | --- |
| 0 | `docs/phase-0-audit-design` | `FEATURE_PARITY.md`, `DECISIONS.md`, `CLAUDE.md`, design spec, this plan | ☑ Approved 2026-12-22 (all recommendations) |
| 1 | `feat/phase-1-scaffold` | Monorepo, tooling, CI, spikes | ☑ All eight spikes pass (DECISIONS, "Phase 1 spike results") |
| 2 | `feat/phase-2-core` | Copied pure modules, their tests, drift check, `types.ts` | ☑ Unit tests and drift check pass (62 files; `headless.ts`/`publicTypes.ts` moved to Phase 3, D24) |
| 3 | `feat/phase-3-headless` | `createDataGrid`, data modes, config, selection, grouping, tree, editing logic, query adapter | ☑ Headless twins pass (D25–D28; `describeFilter`, HeadlessHistory's ref block and the virtualizer/sticky-stack hooks move to Phase 4) |
| 4 | `feat/phase-4-<group>` | UI, one feature group at a time (§4 below) | Each group's parity rows are ☑ (groups 1–14 merged by 2026-12-24; 15–16 move to Step C) |
| 5 | `feat/phase-5-docs` | Site shell, then pages and examples by section | Site builds; no broken links or console errors |
| 6 | `feat/phase-6-release-prep` | E2E, axe, visual, size, bench, README, repro template | The full check is green |
| 7 | (fresh session) | Independent audit from React's source | The user approves the report |

## Phase 1 — scaffold and spikes

1. **Monorepo.** `package.json` (pnpm 12.28, Node ≥ 20, scripts as React's), `pnpm-workspace.yaml` (deny adapter agent
   `skills` installs under `permissions`, as Vue does), `tsconfig.base.json` (React's), `.changeset/`, oxlint config,
   `playwright.config.ts`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, issue templates, `labels.yml`
   (quoted colours, Vue's fix).
2. **Package skeleton** `packages/datagrid`: `svelte.config.js`, `vite.config.ts` (Vitest: jsdom, browser resolve
   conditions, `tests/setup.ts` from React), `@sveltejs/package` build + Tailwind CLI, exports map (spec §6.1),
   `"private": true` pinned by `tests/unit/packageManifest.test.ts`, a placeholder `DataGrid.svelte`.
3. **CI** (`ci.yml`, `docs.yml`, `labels.yml`, `needs-repro.yml`, `release.yml` without the npm publish step): build
   before test (Vue's lesson), drift check against React at the pin, e2e in the Docker image.
4. **Docs shell** on SvelteKit + adapter-static + mdsvex (D3): layout, header, footer, nav from `nav.ts`, one page, one example,
   base path, `<slug>.html` output, 404 and sitemap. Docker e2e smoke spec.
5. **Spikes** (each a test that stays, under `tests/contracts/` or `e2e/spikes/`; throwaway pages are deleted after):
   | Spike | Proves | Pass criteria |
   | --- | --- | --- |
   | S1 virtualizer | 10k rows virtualize and update | Only the window renders; replacing `data` and scrolling update the DOM; no `$derived($virtualizer)` stall; options change without loops |
   | S2 dnd-kit | Column drag by mouse and keyboard | No drag before 6 px; pointer and keyboard (Space, arrows, Space) reorder; Enter doesn't lift; horizontal axis lock; sibling-only drop; whether `OptimisticSortingPlugin` moves Svelte-owned nodes |
   | S3 hotkeys | Isolation and React parity | Two grids and a grid in a detail panel don't answer each other; exact modifiers; `ignoreInputs`; `Shift+/`; cleanup; `formatForDisplay` vs core 0.47; conflict warnings silenced |
   | S4 pacer | Timelines | Throttle 16 ms (leading + trailing) and debounce 300/200 ms match React's; cancelled on unmount |
   | S5 SSR | Server render and hydration | `svelte/server` renders a grid with `createTable` + snippet cells; no DOM/storage/fetch; hydration without mismatch |
   | S6 boundary | Cell error boundary | A throwing `renderSnippet`/`renderComponent` cell inside `FlexRender` shows a fallback; siblings render; `onerror` gets the error |
   | S7 packed package | Works in a new app | `pnpm pack` → fresh Vite + Svelte app (and SvelteKit app) installs it, `svelte-check` with `skipLibCheck: false`, builds, renders, generic `TData` inferred |
   | S8 size | Measurement method | Size of the runtime dependencies through a Vite-built fixture; method recorded (D19) |
6. **Report**: a DECISIONS "Phase 1 spike" table (gate, result, evidence), as Vue's.

## Phase 2 — core

Copy the 29 byte-identical files and the 8 import-only files with their unit tests (`FEATURE_PARITY.md` §8–9), patch
`types.ts`, `parse.ts`, `index.ts`, `styles.css`; port `check-core-drift.mjs` and `core-drift.json` (`react: "aed373c"`,
substitution `@tanstack/react-table` → `@tanstack/svelte-table`); `publicTypes.test` and `publicSurface.test` twins; a
`renderHook` helper for `.svelte.ts` functions (`$effect.root` + flush).

## Phase 3 — headless

Svelte ports of `useRowSelection`, `useInfiniteRows`, `useGridConfig`, `views`, `useServerGroups`, `useTreeData`,
`useCellEditing`, `useGridVirtualizer` (store bridge), `useStickyStacks` (`.svelte.ts` where runes are needed; a file a
copied module imports keeps its `.ts` path, D22); then `useDataGrid.svelte.ts` (`createDataGrid`) and
`svelteQuery.svelte.ts` (`createGridInfiniteQuery`); `headless.ts` and `publicTypes.ts` (D24). Twins: `useGridConfig`,
`useInfiniteRows`, `views`, `selection`, `selectionPerf`, `describeFilter`, `publicSurface`, `publicTypes`,
`HeadlessHistory` (headless block), `ReactQueryAdapter`, SSR "no fetch, no storage".

## Phase 4 — UI feature groups (one session per one to three groups)

1. Body, header and columns · 2. Sorting, resizing, pinning (+ fit columns, column colours, grid size) · 3. Filters ·
4. Selection and range · 5. Toolbar, sidebar, menus (+ external controls) · 6. Export · 7. Persistence and views ·
8. Editing, paste, fill · 9. Grouping (client and server) · 10. Tree data · 11. Master-detail · 12. Row drag ·
13. Pinned rows · 14. Pagination and infinite scroll · 15. Theming, i18n, RTL · 16. Hotkeys and accessibility.

Each group: React code, tests, docs page and Vue version read → behaviours listed → twins written and failing for the
right reason → implementation → full check → React compared again (defaults, disabled states, keyboard, ARIA, RTL,
cleanup) → parity rows updated.

## Phase 5 — docs

Shell (if not complete in Phase 1), then by section: Getting Started → Features → Advanced → Customization → API
Reference (generated tables) → Examples/Recipes → Guides → landing and playground. Every example is a `.svelte` file run
against the local package and shown as its own source. Framework switcher with Svelte added; patches for the React, Vue
and Angular sites handed to the user.

## Phase 6 — e2e and release prep

All 26 specs and helpers, axe pages list, visual baselines in Docker, size budgets proposed from measurements, bench,
README, repro template, CHANGELOG setup; npm publishing workflow only on the user's approval.

## Phase 7 — independent audit

A fresh session rebuilds the feature list from React's source *before* reading `FEATURE_PARITY.md`, then diffs and
reports the gaps.
