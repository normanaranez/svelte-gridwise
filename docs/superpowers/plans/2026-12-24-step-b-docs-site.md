# Step B: the complete docs site — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every one of React's 46 docs pages exists at React's slug, title and nav position, with working Svelte examples for
what is available and an honest "Coming soon" page for what is not, before any new feature is built.

**Architecture:** SvelteKit 3 + adapter-static + mdsvex (D3). `nav.ts` mirrors React's nav exactly; `featureStatus.ts`
says per slug whether a page is `ready` or `soon`, and is tested against the library's unfinished list
(`packages/datagrid/src/core/comingSoon.ts`) and the README's lists. Pages are `.svx` files; examples are `.svelte`
files whose own source the page shows. A Playwright site spec crawls every page (no broken links, no console errors,
axe in light and dark).

**Tech Stack:** SvelteKit 3.6, mdsvex 1.2, Tailwind 4, shiki (code highlighting, as React), Vitest (node) for docs unit
tests, Playwright 1.65.2 + @axe-core/playwright in Docker.

**Spec:** the user's 2026-12-24 directive, Step B (CLAUDE.md rule 14; plan `2026-12-22-svelte-port-phases.md`, "Order
from 2026-12-24"). React's site (`../react-gridwise/apps/docs`) is the reference for content; Vue's
(`../vue-gridwise/apps/docs`) for how a non-React port renders it.

## Global Constraints

- 46 pages at React's slugs, titles and nav order (React `apps/docs/src/nav.ts` at `aed373c`).
- Statuses live in `apps/docs/src/featureStatus.ts`, tested against the README's "Available now"/"Coming soon" lists and
  the unfinished list.
- A Coming soon page: `<meta name="robots" content="noindex">`, left out of the sitemap, links React's page labelled as
  React ("See it in the React docs"). Never a fake demo.
- "Soon" badges in the sidebar for soon pages; a `<Soon>` callout inside ready pages for an unfinished part.
- Spike pages leave the public site; their tests keep running.
- Done = no broken links, no console errors, axe passes in light and dark, full check green. Then show the user and
  WAIT for a yes before anything deploys. The docs workflow deploys on every push to `master`, so the PR is not merged
  until that yes.
- Examples import from `@gridwise/svelte` exactly as an app would; every example renders in jsdom-free SSR prerender
  (the build prerenders every page; `handleHttpError: 'fail'`).
- Every UI string in examples is the app's own; no hard-coded grid strings.
- Title format: `<Title> · GridWise for Svelte` (pinned by `e2e/spikes/docs-shell.spec.ts`); overview: site title.

## Review Focus

- A page whose example throws during prerender or in the browser: the site spec's console-error check must catch it on
  every page, not just one (Task 7).
- Dark mode: grids and code blocks must stay readable (axe colour-contrast in dark, Task 7).
- Base path: every internal link must work under `/svelte-gridwise` (DOCS_BASE); links written as `/features/x` in svx
  break there. Use the `href()` helper (Task 2) and the crawler runs with the base set (Task 7).
- A ready page that documents an unfinished name without a `<Soon>` callout: the featureStatus test scans page sources
  for every unfinished name (Task 1).
- Mobile width: the sidebar must collapse; the crawler runs one pass at 390px wide (Task 7).

---

### Task 1: Navigation and statuses

**Files:**
- Modify: `apps/docs/src/nav.ts` (all 46 pages, React's order, titles, keywords, descriptions, `advanced`, `layout`)
- Create: `apps/docs/src/featureStatus.ts`
- Create: `apps/docs/vitest.config.ts`, `apps/docs/tests/nav.test.ts`, `apps/docs/tests/featureStatus.test.ts`
- Modify: `apps/docs/package.json` (`"test": "vitest run"`)

**Interfaces:**
- Produces: `nav`, `pages`, `pageBySlug(slug)`, `siteUrl`, `pageTitle(page)` (`<Title> · GridWise for Svelte`;
  overview: `GridWise for Svelte`); `type Status = 'ready' | 'soon'`; `featureStatus: Record<string, Status>` (key =
  slug); `statusOf(slug): Status`; `reactUrl(slug): string` (`https://normanaranez.github.io/react-gridwise/<slug>`).

- [ ] Step 1: `nav.test.ts` — `pages.map(p => p.slug)` equals React's 46 slugs in order (the expected list written out
  in the test), titles equal React's; sections equal `['Getting Started','Features','Customization','API Reference','Examples','Guides']`.
- [ ] Step 2: `featureStatus.test.ts` — every nav slug has a status and no other key exists; `hotkeys` is `soon` while
  `COMING_SOON` (imported from `@gridwise/svelte`'s source) contains `openShortcuts`; every `soon` page's title appears in
  the README's "Coming soon" section, and no `ready` page's topic is listed there; every unfinished name that appears in a
  ready page's `.svx` source sits inside a `<Soon>` block.
- [ ] Step 3: run `pnpm --filter docs test` → FAIL (nav has 2 pages).
- [ ] Step 4: implement; statuses: `hotkeys` → `soon` (shortcuts dialog and the keyboard pass are Step C's first group);
  every other page `ready`.
- [ ] Step 5: tests pass; commit `docs(site): full navigation and page statuses`.

### Task 2: Site shell

**Files:**
- Modify: `apps/docs/src/routes/+layout.svelte`, `apps/docs/src/app.css`, `apps/docs/src/app.html`
- Create under `apps/docs/src/lib/`: `SiteHeader.svelte` (brand, search box over nav keywords, theme toggle, GitHub link),
  `SideNav.svelte` (sections, Advanced and Soon badges, collapses under 1024px behind a menu button), `Toc.svelte`
  (h2/h3 of the page), `SiteFooter.svelte`, `theme.svelte.ts` (light/dark stored in localStorage, applied before paint
  by an inline script in `app.html`, sets `colorMode` for examples), `href.ts` (`href(slug)` adds `base`),
  `ComingSoon.svelte` (the soon page body: what it is, status, React link, related ready pages), `Soon.svelte` (inline
  callout), `Callout.svelte`, `Kbd.svelte`, `CodeBlock.svelte` (shiki, light/dark themes, copy button)
- Modify: `apps/docs/vite.config.ts` (mdsvex highlighter → shiki through `CodeBlock`)
- Modify: `apps/docs/src/routes/sitemap.xml/+server.ts` (ready pages only)
- Move: `apps/docs/src/routes/spikes/**` behind `VITE_DOCS_SPIKES=1` (a `+layout.ts` that throws `error(404)` otherwise
  and `prerender = false` then); the e2e build sets the variable (`playwright.config.ts` webServer command); public
  builds and the sitemap have no spikes.
- Test: `e2e/site-shell.spec.ts`

**Interfaces:**
- Consumes: Task 1's `nav`, `statusOf`, `reactUrl`, `pageTitle`.
- Produces: `<Soon>`, `<ComingSoon slug="…" />`, `<Callout kind="note|warning">`, `<Kbd>`, `href(slug)`, `colorMode`
  store read by `<Example>`.

- [ ] Step 1: `site-shell.spec.ts` — a soon page (`/hotkeys`) has `noindex`, a link named "See it in the React docs"
  pointing at React's `/hotkeys`, and no `role="grid"`; the sitemap has 45 URLs and no `/hotkeys` or `/spikes`; the nav
  shows a "Soon" badge on Hotkeys only; the theme toggle switches `data-theme` on `<html>` and survives a reload;
  `/spikes/virtualizer` is 404 in a build without the flag.
- [ ] Step 2: run `pnpm test:e2e:docker e2e/site-shell.spec.ts` → FAIL.
- [ ] Step 3: implement (React's DocLayout and site components are the reference for layout and copy).
- [ ] Step 4: spec passes; `e2e/spikes/*` still pass with the flag; commit `docs(site): layout, theme, coming-soon pages`.

### Task 3: API tables from `types.ts`

**Files:**
- Create: `apps/docs/scripts/generate-api.ts` (port of Vue's: TypeScript compiler API over
  `packages/datagrid/src/types.ts` → `src/generated/api.json` with each interface's members: name, type text, default
  from `@default`, description, `deprecated`)
- Create: `apps/docs/src/lib/PropsTable.svelte` (`<PropsTable of="DataGridProps" />`; a member in `COMING_SOON` shows a
  Soon badge)
- Modify: `apps/docs/package.json` (`"api"` script; `dev`/`build` run it first)
- Test: `apps/docs/tests/generateApi.test.ts`

- [ ] Step 1: test — `DataGridProps` has `columns` (required, description non-empty), `height` default `480`,
  `DataGridRef.openShortcuts` present; `GridColumnMeta.align` present; output is deterministic (two runs equal).
- [ ] Step 2–4: fail, implement, pass; commit `docs(site): generated API tables`.

### Task 4: Example infrastructure and shared data

**Files:**
- Modify: `apps/docs/src/lib/Example.svelte` (React's Example/LiveExample: title, live demo, source tab highlighted
  by CodeBlock, `colorMode` from the site theme, optional `height`)
- Copy: React `src/examples/columns.ts`, `mockApi.ts`, `toolbar.ts` → `apps/docs/src/examples/` (pure TS; only the import
  of `@gridwise/react` types → `@gridwise/svelte`); add to `scripts/core-drift.json` as `patch`
- Test: `apps/docs/tests/examples.test.ts` — every `src/examples/*.svelte` file is used by at least one page, and every
  `<Example name>` in a page names a file that exists.

- [ ] Steps: test fails, implement, passes, commit `docs(site): example frame and shared example data`.

### Tasks 5–10: Pages, one nav batch each

Each task ports its pages and their examples. For every page: read React's `.mdx`, its examples and Vue's version;
write `src/routes/<slug>/+page.svx` with the same headings (same text, same depth) and prose with React's syntax
swapped for Svelte's (props, snippets, `bind:this`, `createDataGrid`); port each example `X.tsx` → `X.svelte`
(same name, same data, same behaviour). A part that isn't available goes in `<Soon>`; a `soon` page is only
`<ComingSoon slug="…" />` plus React's intro paragraph. Props tables use `<PropsTable>`. Each task ends with
`pnpm --filter docs build` (prerenders everything; fails on any error), `pnpm --filter docs test`, and
`pnpm test:e2e:docker e2e/site.spec.ts` once Task 7's spec exists, then a commit `docs(<area>): <pages>`.

- **Task 5 — Getting started and data:** `getting-started`, `features/sorting`, `features/filtering`,
  `features/row-selection`, `features/virtualization`, `features/infinite-scroll` (incl. Svelte Query), `features/pagination`,
  `features/tree-data`, `features/grouped-columns`.
- **Task 6 — Columns and rows:** `features/cell-range`, `features/export`, `features/header-menu`,
  `features/drag-and-drop`, `features/resizing`, `features/pinning`, `features/pinned-rows`, `features/row-drag`,
  `features/alignment`, `features/column-colors`.
- **Task 7 — Panels, state, quality gate:** `features/sidebar`, `features/toolbar` (shortcuts control in `<Soon>`),
  `features/external-controls` (`openShortcuts` in `<Soon>`), `features/persistence` (`bind:config` in `<Soon>`),
  `features/saved-views`, `features/error-handling`; plus `e2e/site.spec.ts`: for every nav page at 1400px (and the
  first 10 at 390px): status 200, no console errors or page errors, every `<a href>` on the page that is internal
  resolves to 200, axe (wcag2a/aa, reduced motion) passes in light and in dark.
- **Task 8 — Advanced and customization:** `advanced/cell-editing`, `advanced/fill-handle`, `advanced/row-grouping`,
  `advanced/master-detail`, `theming` (`DataGridThemeProvider` in `<Soon>`), `features/i18n-rtl`, `hotkeys` (soon),
  `headless`.
- **Task 9 — API reference:** `api/props`, `api/column-def`, `api/events`, `api/ref`, `api/config`, `api/storage`.
- **Task 10 — Overview, playground, examples and guides:** `/` (React's overview: hero, live demo, feature tour, other
  frameworks; the market demo and showcases as in React), `playground`, `recipes`, `performance` (the in-browser bench
  is real; no React numbers presented as Svelte's), `contributing`, `changelog` (renders
  `packages/datagrid/CHANGELOG.md`), `versioning`.

### Task 11: Finish

- [ ] FEATURE_PARITY §11–13 rows set from the site spec; DECISIONS D44 (site structure, statuses, spikes flag);
  CLAUDE.md lessons for anything surprising.
- [ ] Full check + `pnpm test:e2e:docker` (all specs) + `pnpm install --frozen-lockfile`.
- [ ] Fresh reviewer on the branch; fix Critical/Important with tests.
- [ ] Push, open the PR, watch CI. **Do not merge**: merging deploys the site. Show the user (pages, statuses,
  screenshots of light/dark) and wait for a yes to deploy.
