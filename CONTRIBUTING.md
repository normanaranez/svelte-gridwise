# Contributing to GridWise

Thanks for your interest in improving `@gridwise/svelte`! This guide covers how to set up the
repo, the checks your change needs to pass, and how we handle releases and API changes.

By participating you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Before you start

- **Bugs:** open an issue using the bug template, with a minimal reproduction built from
  [`examples/repro-template`](examples/repro-template). Issues without one get the `needs-repro`
  label and close after 14 days.
- **Small fixes** (typos, docs, obvious bugs): just open a PR.
- **Features and public API changes:** open a Discussion or feature request first — see
  [Proposing public API changes](#proposing-public-api-changes). PRs that change the public API
  without prior agreement will usually be asked to go through that step.
- Looking for something to work on? Try issues labelled
  [`good first issue`](https://github.com/normanaranez/svelte-gridwise/labels/good%20first%20issue) or
  [`help wanted`](https://github.com/normanaranez/svelte-gridwise/labels/help%20wanted).

## Setup

Requirements: **Node 24** and **pnpm 12** (the exact version is pinned in `package.json`'s
`packageManager` field; `corepack enable` will pick it up).

```sh
git clone https://github.com/<you>/svelte-gridwise.git
cd svelte-gridwise
pnpm install
pnpm dev          # docs site with the library, at http://localhost:5173
```

pnpm only runs dependency build scripts that are allow-listed in `pnpm-workspace.yaml`
(`allowBuilds`). If `pnpm install` lists packages "awaiting approval", you don't need to approve
them to work on the repo. Don't add entries to `allowBuilds` or `minimumReleaseAgeExclude` in a PR
unless the change genuinely needs it, and explain why.

## Scripts

Run from the repository root:

| Command                   | What it does                                                     |
| ------------------------- | ---------------------------------------------------------------- |
| `pnpm dev`                | Start the docs site (`apps/docs`) in dev mode                    |
| `pnpm build`              | Build the library, then the docs site                            |
| `pnpm lint`               | Lint `packages/` and `apps/` with oxlint                         |
| `pnpm typecheck`          | Type-check every workspace package                               |
| `pnpm test`               | Run unit/component tests in every workspace package (Vitest)     |
| `pnpm changeset`          | Add a changeset describing your change (see below)               |

Package-specific commands use filters, e.g.:

```sh
pnpm --filter @gridwise/svelte test:watch   # Vitest in watch mode
pnpm --filter @gridwise/svelte build        # build only the library
pnpm --filter @gridwise/svelte bench        # time the hot paths on 100k rows (fails over budget)
pnpm --filter repro-template dev            # run the reproduction template
```

## Project layout

```
packages/datagrid/        the published library (@gridwise/svelte)
  src/index.ts            main entry: DataGrid, themes, locales, storage adapters, public types
  src/headless.ts         headless entry (@gridwise/svelte/headless)
  src/types.ts            public props and types — changes here are public API changes
  src/DataGrid.svelte     the styled component (ref API via bind:this)
  src/core/               createDataGrid, column tree, TanStack Table features
  src/features/           one folder per feature (sort, filter, selection, export, persistence, ...)
  src/components/         UI building blocks (header, cells, menus, sidebar, toolbar)
  src/theme/              tokens, presets and DataGridThemeProvider
  src/styles.css          Tailwind v4 entry compiled to dist/styles.css
  tests/                  Vitest + Testing Library Svelte (jsdom) and svelte/server SSR tests
apps/docs/                documentation site (SvelteKit + adapter-static + mdsvex)
  src/routes/             one +page.svx per page, at the React site's paths
  src/examples/           live examples; each page shows the example file's own source
  scripts/generate-api.ts generates the props reference from src/types.ts
examples/repro-template/  minimal app for bug reproductions
e2e/                      Playwright specs: the docs site crawl (axe in light and dark), site shell, spikes
.changeset/               pending changesets
.github/                  CI, release, docs deploy, issue templates, labels
```

## Shared logic: `@gridwise/core`

Logic that needs no framework (filters, editing, export, clipboard, saved config, themes, the English
locale) is in [`@gridwise/core`](https://github.com/normanaranez/core-gridwise), which all four GridWise
grids use. Fix it there first; a new core release then reaches this package through its version range.

To try a core change here before it is released, check out `core-gridwise` next to this repo and run, in
`core-gridwise`:

```sh
node scripts/use-local-core.mjs ../svelte-gridwise            # install your local core here
node scripts/use-local-core.mjs ../svelte-gridwise --restore  # undo
```

Don't commit what the first command changes (`pnpm-workspace.yaml` and `pnpm-lock.yaml`).

## Testing

Every bug fix should come with a test that fails without the fix; every feature needs tests for
its behaviour.

- **Unit and component tests** use [Vitest](https://vitest.dev) with jsdom and
  [Testing Library](https://testing-library.com). They live in `packages/datagrid/tests`. Test
  behaviour through the public API (render `<DataGrid>`, interact with `user-event`, assert on
  what users see and on callback arguments) rather than internal state.
- **Browser tests** use [Playwright](https://playwright.dev) with
  [`@axe-core/playwright`](https://github.com/dequelabs/axe-core-npm) for accessibility checks.
  Use them for anything jsdom can't model: virtualization and scrolling, layout and pinning,
  drag and drop, resizing, focus and keyboard navigation, clipboard, and axe scans of new UI.
  Run them with `pnpm test:e2e:docker` (Playwright in the Docker image CI uses; pass spec files
  to run fewer), or install browsers with `pnpm exec playwright install --with-deps` and run
  `pnpm test:e2e` (add `--ui` to debug).
- **What the browser tests cover.** Everything is tested in a simulated DOM (jsdom). In a real browser, a
  basic grid's hydration is checked, every page of the docs site is loaded with its live examples (no console
  errors, axe passing in light and dark), and keyboard navigation through a large virtualized grid, the shortcuts
  dialog, right-to-left layouts (arrow keys, pinned columns, resizing) and the grid's ARIA are tested, and so are
  sorting, column drags (pointer and keyboard, across pinned zones and in the sidebar column tree), resizing,
  pinning, cell editing, copy and paste, the cell menu, the fill handle, column colours, `fitColumns`, row grouping
  (headers dropped on the group panel, chips dragged by pointer and keyboard, with their announcements),
  master-detail, pagination, pinned rows, row drag, tree data and the views panel, and each of the six theme presets
  is compared with screenshots in light and dark.
- Changes to keyboard handling, focus or ARIA attributes should be checked with a screen reader
  where possible, and must keep axe scans clean.
- Performance-sensitive changes (rendering, virtualization, filtering) should note before/after
  numbers in the PR, e.g. from the browser's performance panel or the docs site's performance page.

Before pushing:

```sh
pnpm lint && pnpm typecheck && pnpm test
```

CI runs the same checks plus a full build on every PR.

## Changesets

We use [Changesets](https://github.com/changesets/changesets) to version the package and write the
changelog. If your PR changes anything a user of `@gridwise/svelte` could notice — a fix, a new
feature, a new prop, a style change — add a changeset:

```sh
pnpm changeset
```

Choose the bump type (`patch` for fixes, `minor` for features, `major` for breaking changes, which
must be called out clearly) and write a one- or two-sentence summary
for the changelog, written for users. Commit the generated file in `.changeset/`.

Docs-only, test-only and tooling changes don't need a changeset.

Branch from `develop` and open your PR into `develop`. When the maintainer releases, `develop` is merged
into `master`, which publishes to npm with provenance. See [`.changeset/README.md`](.changeset/README.md).

## Commit conventions

We use [Conventional Commits](https://www.conventionalcommits.org):

```
<type>(<optional scope>): <summary in the imperative, lower case>
```

- Types: `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `build`, `ci`, `chore`, `style`.
- Scopes: `datagrid`, `docs`, `repro`, or a feature area such as `filter`, `export`, `theme`.
- Mark breaking changes with `!` (`feat(datagrid)!: ...`) and a `BREAKING CHANGE:` footer.

Examples: `fix(filter): keep set filter options when data reloads`,
`feat(theme): add high-contrast preset`, `docs: explain server-side grouping`.

PRs are squash-merged, so the PR title should follow the same format. The changelog itself comes
from changesets, not commit messages.

## Proposing public API changes

The public API is everything exported from `@gridwise/svelte` and
`@gridwise/svelte/headless`, including:

- `DataGridProps`, column `meta` options, `DataGridRef` methods and all exported types
  (`packages/datagrid/src/types.ts`);
- the `GridConfig` shape stored by persistence (changing it needs a `CONFIG_VERSION` bump and a
  migration path);
- theme tokens and `--dg-*` CSS variables, `classNames` slots, locale keys and default hotkeys.

To propose a change:

1. Open a Discussion (Ideas category) or a feature request describing the problem, the proposed
   API (TypeScript signatures and a usage example), alternatives, and how it interacts with
   existing props (client vs server data, persistence, RTL, headless).
2. Wait for a maintainer to agree on the shape before writing much code. Prototypes are welcome
   to support the discussion.
3. In the PR: link the discussion, update `types.ts` JSDoc (the docs props table is generated from
   it), add docs and tests, and add a changeset. Breaking changes also get the `breaking` label and
   a migration note in the changeset.

Prefer additive, opt-in changes. Deprecate before removing: keep the old API working with a
`@deprecated` JSDoc tag for at least one minor release.

## Documentation

Docs live in `apps/docs` as mdsvex pages (`src/routes/<slug>/+page.svx`) with live examples in
`src/examples/`. Update or add a page for user-facing changes, and keep examples small and
runnable. A feature that isn't finished keeps its page `soon` in `src/featureStatus.ts`, or sits in
a `<Soon>` callout on a ready page; the docs tests check both against the README. The props reference is generated from `packages/datagrid/src/types.ts`
by `pnpm --filter docs api`.

## Pull request checklist

The PR template has the checklist; in short: tests, docs, changeset, lint/typecheck passing, and
no unplanned public API changes. Keep PRs focused — one fix or feature per PR is much easier to
review.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
