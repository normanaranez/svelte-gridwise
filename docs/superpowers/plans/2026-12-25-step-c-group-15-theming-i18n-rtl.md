# Step C, group 15: theming, i18n and RTL

> For agentic workers: one fresh subagent per task, in order; ledger at
> `.superpowers/sdd/2026-12-25-step-c-group-15-theming-i18n-rtl/progress.md`.

**Goal:** finish React's theming, localisation and right-to-left features in `@gridwise/svelte`:
`DataGridThemeProvider`, `theme`/presets/`colorMode`/densities/`rowHeight`, every `--dg-*` variable and root data
attribute, `locale` merged over `en` (every key rendered where React renders it), and `dir="rtl"` mirroring layout,
arrow keys and resize direction, as React `aed373c` does.

**Branch:** `feat/phase-4-theming-i18n` (from master `2dc50a4`).

**Done when (rule 14):** tests pass; the theming and i18n-rtl docs pages are full with working examples (no `<Soon>`
for `DataGridThemeProvider`); statuses ready; README lists updated; a `minor` changeset; then a release is offered and
waits. The PR touches `packages/datagrid` and `apps/docs`, so merging deploys the docs and needs a yes (rule 4).

## Global constraints

- React `aed373c` decides behaviour (`src/theme/*`, `src/features/i18n/*`, `DataGrid.tsx`, its tests, `e2e/grid.spec.ts`);
  Vue `f1723be` shows how. Both read-only.
- Public API: `DataGridThemeProvider` is React's export and was approved in Phase 0 as a component with a `children`
  snippet whose context passes getters (D6, FEATURE_PARITY §1.1). Adding it to `index.ts` is that approved addition;
  any other export or signature change is asked first (rule 1).
- Tests first; React twins keep file and test names; flaky means broken; FEATURE_PARITY ticked only where tested.

## Task 1: theming

`theme/ThemeProvider.svelte` exported as `DataGridThemeProvider` (`theme`, `colorMode`, `density`, `children`),
context through getters (D6), the grid's precedence (own props over the provider), presets, `ThemeOverrides` with
`base`, every `--dg-*` variable on the root, `data-dg-mode`/`data-dg-theme`/`data-dg-density`, densities and the
`rowHeight` override, the stylesheet rows. Twins from React's tests that cover these (DataGridBehaviour, ssr,
publicSurface main-entry list, publicTypes); Svelte-only tests for the rest.

## Task 2: i18n and RTL

`locale` merged over `en` (LocaleProvider per D22), every locale group rendered and asserted where React renders it
(FEATURE_PARITY §5 rows), `dir="rtl"`: mirrored layout, ArrowLeft/Right and Shift+Arrow mirrored, resize direction,
pinned sides; SSR renders RTL and themed grids; twins from `locale.test.ts` and the RTL parts of React's tests and
`e2e/grid.spec.ts` (real-browser RTL resize and arrows).

## Task 3: docs and records

Theming page: drop the `<Soon>` for the provider, document and demo `DataGridThemeProvider` as React's page does;
i18n-rtl page checked against what now works; the docs' DocsSettings theme preset and RTL pickers and ExampleSettings
(FEATURE_PARITY §13) if React's site has them; examples move from `exampleColorMode()` to the provider where React's
use it; `featureStatus` soonParts drops the provider; README; FEATURE_PARITY; DECISIONS; `minor` changeset.

## Task 4: finish

Full check + all e2e in Docker + `pnpm install --frozen-lockfile`; fresh reviewer; fix Critical/Important with
tests; push, open the PR, watch CI; stop for the user (merge deploys the docs; release offer).
