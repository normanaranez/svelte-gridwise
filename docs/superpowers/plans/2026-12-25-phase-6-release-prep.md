# Phase 6: e2e and release prep

> For agentic workers: one fresh subagent per task, in order; ledger at
> `.superpowers/sdd/2026-12-25-phase-6-release-prep/progress.md`.

**Goal:** every React e2e spec has a Svelte twin that passes in Docker, visual baselines are recorded, size budgets
are set from measurements, the headless bench runs in CI, the repro template exists, and the README/CHANGELOG are
ready for 1.0.0 (FEATURE_PARITY §10 and the Phase 6 row of `2026-12-22-svelte-port-phases.md`).

**Branch:** `feat/phase-6-release-prep` (from master `18e0286`).

## Global constraints

- React `aed373c` decides behaviour: `e2e/*.spec.ts` (26 specs, 103 tests) and `e2e/helpers.ts`, `packages/datagrid/bench/run.ts`,
  `.size-limit.json`, `examples/repro-template`. Vue `f1723be` shows how. Both read-only.
- Twins keep React's file and test names and assertions; only locators/fixtures change. A test that can't apply to
  Svelte gets a written reason in FEATURE_PARITY §10 (never silently dropped). Flaky means broken: each new spec runs
  `--repeat-each=3` in Docker.
- A failing twin is a finding: fix the library or the docs at the root (failing test first), never loosen the spec.
- No public API change without asking (rule 1).

## Task 1: grid behaviour specs

`grid` (the 17 non-RTL tests), `header`, `cell-menu`, `column-colors`, `editing`, `external-controls`, `fill-handle`,
`fit-columns`, `fit-scrollbars`, `grid-size`, plus the rest of `helpers.ts`.

## Task 2: feature specs

`grouping`, `master-detail`, `pagination`, `pinned-rows`, `row-drag`, `sidebar-strip`, `tree`, `views` (closes the
group-chip announcement rows left ◐ in group 15).

## Task 3: site specs and visual baselines

`brand`, `frameworks`, `install`, `landing`, `overview`, `seo` (adapted to the Svelte site where React's checks
React-only things, with reasons), and `visual.spec` with baselines recorded in the Playwright Docker image and looked at.

## Task 4: budgets, bench, repro template, CHANGELOG

Size budgets set from measurements (React's style, headroom stated) in `.size-limit.json`/`size/build.mjs`; the
headless bench (`bench/run.ts` twin) with a CI step as React's; `examples/repro-template` (SvelteKit or Vite +
Svelte, StackBlitz-ready) with its CI type-check as React's, and the bug template / needs-repro / CONTRIBUTING links
pointed back at it; CHANGELOG setup checked.

## Task 5: finish

Full check + all e2e + `pnpm install --frozen-lockfile`; fresh reviewer; fixes; push, PR, CI, merge (rule 4); then
the next phase (Phase 7 audit).
