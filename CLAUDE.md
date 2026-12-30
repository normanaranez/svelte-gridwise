# CLAUDE.md

How to work in this repo. Read it at the start of every session. `CONTRIBUTING.md` is the human guide; this file adds the rules and lessons an agent needs. When they disagree, this file wins (and fix the other one).

## The project

`@gridwise/svelte`: the Svelte 5 port of `@gridwise/react` (AG Grid-style data grid on TanStack Table v9, TanStack Virtual, dnd-kit and Tailwind v4), with full feature parity. pnpm monorepo, built and run the way `../react-gridwise` and `../vue-gridwise` are.

| Path | What |
| --- | --- |
| `packages/datagrid/` | The published library (`@sveltejs/package`) |
| `packages/datagrid/src/types.ts` | Public props and types. **Any change here is a public API change** |
| `packages/datagrid/src/core/useDataGrid.svelte.ts` | All grid logic without markup (`createDataGrid`, also the headless entry) |
| `packages/datagrid/src/DataGrid.svelte` | The styled component: layout, keyboard navigation, export, ref API (exports used through `bind:this`) |
| `packages/datagrid/src/features/<area>/` | One folder per feature, mirroring React's folders |
| `packages/datagrid/tests/{unit,components,contracts,ssr,types}` | Vitest + Testing Library Svelte (jsdom); `contracts/` pins the official Svelte libraries' behaviour |
| `apps/docs/` | Docs site (SvelteKit + adapter-static + mdsvex, D3; structure D44): React's 47 pages as `src/routes/<slug>/+page.svx`, nav in `src/nav.ts`, `ready`/`soon` statuses in `src/featureStatus.ts`, shared pieces in `src/lib/` (`#lib/…`), tests in `apps/docs/tests/` |
| `apps/docs/src/examples/*.svelte` | Live examples; the docs show each file's own source (`<Example name files>`) |
| `examples/repro-template/` | Vite + Svelte app for bug reproductions (private, Changesets-ignored; the bug template and needs-repro link it) |
| `e2e/` | Playwright: `site.spec` crawls every docs page of the public build (links, console, axe light/dark), `site-shell.spec`, `spikes/` (Phase 1 spike pages, built only with `VITE_DOCS_SPIKES=1`) |
| `docs/FEATURE_PARITY.md` | Row-by-row parity inventory with React; keep statuses true |
| `docs/DECISIONS.md` | Every dependency choice and every intentional difference from React |
| `docs/superpowers/{specs,plans}/` | Design specs and implementation plans |
| `scripts/check-core-drift.mjs`, `scripts/core-drift.json` | Copied React modules stay in step with React at the pinned commit |
| `../react-gridwise` | The React source this ports (`@gridwise/react` 4.16.0, commit `c33b8fa`). **Read-only** |
| `../vue-gridwise` | The Vue port, the precedent for non-React solutions (`@gridwise/vue` 2.7.1, `f1723be`). **Read-only** |
| `../core-gridwise` | `@gridwise/core`: the framework-free logic the React, Vue, Svelte and Angular grids share (filters, editing, export, clipboard, saved config, themes, English locale) |

Naming: the product is **GridWise**; the npm package is `@gridwise/svelte`; the component is `<DataGrid>`. Repo `github.com/normanaranez/svelte-gridwise`, docs `https://normanaranez.github.io/svelte-gridwise/`.

Default branch: `master` (not `main`). Releases come from Changesets via `.github/workflows/release.yml`, as in react-gridwise: pending changesets open the Version Packages PR from `changeset-release/master` (as in React and Vue, the repo doesn't let Actions open PRs, so the release run fails at that step and the PR is opened from the owner's account with `gh pr create --head changeset-release/master --title "chore: version packages"`; its CI then runs as any PR's); merging that PR publishes to npm (`pnpm release`, provenance, `NPM_TOKEN` secret), so it needs the user's yes (D18).

## Branches and releases

- **Branch from `master` and open the PR into `master`.** There is no `develop` step (user, 2026-12-27).
- **Before a PR is merged, everything has been tested:** every check in the definition of done and the browser tests ran on the final code, and CI is green. A failure is fixed or explained to the user first, never waved through.

## Rules (always)

1. **Ask before changing the public API.** That is anything exported from the package: `types.ts`, `DataGridRef` members, column `meta`, `GridConfig` (a stored-shape change bumps `SCHEMA.version` in `@gridwise/core`'s `features/persistence/config.ts` and adds a `SCHEMA.migrations` entry), locale keys, CSS variables, `classNames` slots, default hotkeys, snippet and callback prop signatures. Show the TypeScript signature and a usage example, and wait for a yes.
2. **After each step, run the app and the tests before moving on.** "Tests pass" means the commands below were run in this session and their output was read.
3. **Never add Claude attribution** (`Co-Authored-By: Claude`, "Generated with Claude Code") to commits or PRs.
4. **Never commit, push, merge, tag or publish without being asked.** Work on a feature branch (`feat/<name>`), never directly on `master`. Standing exception (user, 2026-12-22): when a phase is finished and the full check is green, commit it, push the branch, open the PR and squash-merge it, then stop for review. Except: `docs.yml` deploys the public docs site on every push to `master`, so a PR that touches the paths it deploys on (`apps/docs/`, `packages/datagrid/`, `pnpm-lock.yaml`, `docs.yml` itself) is opened but not merged until the user says yes to deploying it (rule 14). Since 2026-12-25 (user: "if you are done with the phase go with the next one, no need to ask me again") a finished phase's PR is merged once CI is green (the docs site is already public) and the next phase starts without asking. Releases, tags and npm publishes (merging a Version Packages PR) still need a yes.
5. **Never paste, store or use secrets** (npm tokens and the like). If one shows up in chat, tell the user to revoke it. If a push fails on authentication, say so; never ask for a token.
6. **Write tests first.** Write the test, watch it fail for the right reason, then implement. Every bug fix ships with a test that fails without the fix. Never delete, skip or loosen a test to get to green.
7. **Record what you learn.** When something surprising costs you time, add a dated line to [Lessons learned](#lessons-learned) in the same change.
8. **Run the full test suites for any feature a change touches**, and read the output, before calling a step done.
9. **Never modify anything in `../react-gridwise` or `../vue-gridwise`.** Read and copy from them; patches for their framework switchers go to the user as text.
10. **Official Svelte libraries only.** `@tanstack/svelte-table`, `svelte-virtual`, `svelte-pacer`, `svelte-hotkeys`, `svelte-query`, `@dnd-kit/svelte`. Read an adapter's installed `.d.ts` (and `skills/` folder) before using it, not memory. Bridge a gap with a thin wrapper on top of it; if it can't match React even with a wrapper, stop and tell the user. Never swap the library.
11. **Parity is the product.** React decides *what* the grid does; Vue shows *how* a non-React port solved it. Where they differ, React wins unless `../vue-gridwise/docs/DECISIONS.md` gives a reason that holds for Svelte. Every change keeps `docs/FEATURE_PARITY.md` true; tick a row only when a test covers it; every deliberate difference gets a `docs/DECISIONS.md` entry. Never drop or simplify something silently: mark it ⛔ with the reason and move on.
12. **Every React test has a Svelte twin** with the same file name and test name, or a written reason why not. Keep the assertions; change only how things render and fire events.
13. **One step per session** (user, 2026-12-24: Step A first release, Step B docs site, Step C remaining feature groups, hotkeys and accessibility first), on a feature branch, ending with a stop for the user's review (`docs/superpowers/plans/2026-12-22-svelte-port-phases.md`).
14. **Releases** (user, 2026-12-24): `@gridwise/svelte` shipped early (0.1.0) with what worked and is stable since 1.0.0 (D55): only a major release breaks the public API, and a renamed name keeps working, marked `@deprecated`, until the next major. An npm publish and making the docs site public always need the user's yes; the standing merge approval covers neither. The user runs a manual publish; never ask for, read or store a token. Every prop, column meta field or ref method that isn't finished is in the library's one typed unfinished list and warns once in development (`[svelte-gridwise] "x" is coming soon and has no effect yet.`), and is listed under "Features still coming" on the docs site's Versioning page, never in the README. A Step C group is done only when its tests pass, its docs page is full with working examples, its status is ready, its names leave the unfinished list, the README's Features list is updated and a changeset is added; then offer a release and wait. The README (the npm page) has exactly react-gridwise's headings and follows its sections paragraph for paragraph (D54, user 2026-12-26): Svelte-only material goes on the docs site, not in a README subsection.
15. **Framework-free logic belongs in `@gridwise/core`, not here.** Pure functions, stores without reactivity, constants, locale strings and themes go there; components, reactive code, drag and drop, and anything typed with TanStack Table stay. Change core first, test it here before its release with `node scripts/use-local-core.mjs ../svelte-gridwise` (run in `../core-gridwise`; `--restore` undoes it), release it, then raise the `@gridwise/core` range. Never commit that override, a `file:` or `link:` dependency, or core's source. `types.ts` keeps the public types, and core has its own copy of the framework-free ones: change both (`coreTypes.test.ts` fails when they differ).

## Commands

Run from the repo root unless noted.

| Command | When |
| --- | --- |
| `pnpm dev` | Docs site with the live library (`VITE_DOCS_SPIKES=1 pnpm dev` adds the spike pages) |
| `pnpm --filter docs test` | Docs tests: nav, statuses vs the Versioning page's "Features still coming" and the unfinished list, examples shown, `api.json` current |
| `pnpm --filter docs api` | Regenerate `apps/docs/src/generated/api.json` after changing `types.ts` (commit it) |
| `pnpm --filter @gridwise/svelte exec vitest run [file]` | Library tests; pass a file while iterating |
| `pnpm typecheck` | `svelte-check` in every package |
| `pnpm lint` | oxlint |
| `pnpm test` | All workspace tests |
| `pnpm build` | Library, then docs |
| `pnpm --filter @gridwise/svelte size` | Bundle sizes: one Vite build per entry (`size/build.mjs`), measured by `size-limit` (D19). Budgets from measurement, React's rule: measured, rounded up to the next whole kB, plus 1 kB (D50); raising one is a recorded decision |
| `pnpm --filter @gridwise/svelte bench` | React's headless benchmark (`bench/run.ts`, copied): 100k-row filters, export, clipboard against budgets; CI runs it |
| `pnpm --filter repro-template check` | `svelte-check` of `examples/repro-template` (the bug-report app). Run after `pnpm build` |
| `pnpm --filter @gridwise/svelte test:pack` | Packs the tarball and installs it into a fresh Vite app and a fresh SvelteKit app (type-check, build, prerender). Run after `pnpm build`; takes 1–2 min |
| `pnpm check:drift` | Copied React modules and twin tests still match React at the pin; `--write` regenerates the recorded patches |
| `pnpm check:twins` | Every React test at the pinned commit has a twin here with the same file name and title. A title that names the framework goes in `titles`, a test that can't be ported in `notPorted` with its reason (`scripts/test-twins.json`) |
| `pnpm test:e2e:docker` [spec…] | Playwright in the same Docker image CI uses. Use this, not `pnpm test:e2e` |
| `pnpm changeset` | Add a changeset for any user-visible change |

**Full check (definition of done):** `pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm --filter @gridwise/svelte size && pnpm --filter @gridwise/svelte test:pack && pnpm check:drift && pnpm check:twins`, then `pnpm test:e2e:docker` when UI, keyboard, focus, layout, ARIA or the docs changed.

## Testing standards

- **Test behaviour through the public surface.** Render `<DataGrid>` with `@testing-library/svelte`, act like a user, and assert on what's on screen (roles, names, text, ARIA attributes) and on callback arguments (`onSelectionChange`, `onConfigChange`). Unit-test pure modules directly.
- **Name tests by behaviour**, for example `'blank values form one "(Blank)" group'`.
- **Where tests go:** `tests/components/<Feature>.test.ts` for UI behaviour, `tests/unit/<module>.test.ts` for pure logic, `tests/contracts/` for adapter behaviour we rely on, `tests/ssr/` for server rendering and hydration, `e2e/<feature>.spec.ts` for what jsdom can't do (drag and drop, scrolling and virtualization, real focus, layout). A new docs page goes in `apps/docs/src/nav.ts` and `featureStatus.ts`; `e2e/site.spec.ts` crawls every page in the nav.
- **Snippets in tests:** render through a small test component, or `createRawSnippet` for a one-off.
- **`.svelte.ts` functions in tests:** `renderHook`/`act`/`waitFor` from `tests/renderHook.svelte.ts`, React Testing Library's shape (synchronous flushes, `context` in place of `wrapper`). The function runs **once** (React re-runs the callback each render), so a twin passes options through a getter: `renderHook((p) => createX(() => ({ query: p.query })))`, and a React test that mutates a closure variable before `rerender()` moves it into `initialProps`. A `props.x` read while the function runs throws unless a getter, `$derived` or `$effect` also reads that prop (`eagerProps: true` for a deliberate initial value). Assertions stay React's. A test file that uses runes is named `*.svelte.test.ts`.
- **Tests and modules still copied from React** (the shared pure ones are in `@gridwise/core`) stay byte-identical except the adapter import; list each in `scripts/core-drift.json` (files copied from React's docs site, such as `apps/docs/src/examples/mockApi.ts`, go in its `docs` section, by repo-root path). A React hook file whose Svelte port needs no runes keeps its `.ts` path (D22).
- **Server data in tests:** fake `fetchPage`/`fetchGroups` with `vi.fn`. For ordering bugs, hold promises open and resolve them out of order.
- **jsdom gotchas** (inherited; all hit for real in React or Vue):
  - `fireEvent.click` does not focus a cell. Focus it with `fireEvent.mouseDown(cell); fireEvent.mouseUp(cell);`, then send keys to the grid element (`screen.getByRole('grid' | 'treegrid')`).
  - Focus moves in `requestAnimationFrame`, so assert focus inside `waitFor`.
  - An active filter highlights matches, which splits cell text, so `getByText('Ada')` fails. Find the row by `textContent` instead.
  - A grid is `role="treegrid"` while grouped or with tree data and `role="grid"` otherwise.
  - React's `fireEvent.blur` also dispatches `focusout`; a Svelte twin of a blur test fires `focusOut` (Vue's lesson).
- **Playwright:** a locator like `[aria-expanded="false"]` re-resolves after the state changes. Pin rows by `data-row-id` before acting on them. `getByRole(…, { name })` matches substrings: use `exact: true` when the name is under test.
- **Flaky means broken.** Re-run a new async test three times before calling it green.

## Code conventions

- TypeScript strict. Svelte 5 runes only: `$state`, `$state.raw`, `$derived`, `$props`, `$bindable`, snippets, `onclick`. No `export let`, `$:`, `<slot>`, `on:click`, `createEventDispatcher`.
- `TData` stays generic through `<script lang="ts" generics="TData extends RowData">`. No `any` in the public API.
- Same file in the same folder as React (`Foo.tsx` → `Foo.svelte`; a hook file → `.svelte.ts` when it uses runes), same Tailwind class strings, same `data-dg-*` attributes, same CSS variables.
- Modules and tests still copied from React (the shared pure ones are in `@gridwise/core`) stay byte-identical except for `@tanstack/react-table` → `@tanstack/svelte-table`. List every copied file in `scripts/core-drift.json` (`same` or `patch`).
- **Derive, don't effect.** Compute with `$derived`. Use `$effect` only for real side effects (DOM, listeners, timers, network), always with cleanup. Before porting a `useEffect`, ask whether it is derived state or an event handler.
- **Getters in, getters out.** Reactive inputs to `.svelte.ts` functions are getters (`() => options`); never destructure them. Returned objects expose value members as getters and keep methods stable.
- **Rows:** held in `$state.raw`; never deep-proxy, copy deeply or mutate the app's rows. Per-row work is O(1) and never rebuilds option objects (cache the getter's result in a `$derived` before any loop).
- **Events:** React's bubbling `onFocus`/`onBlur` → `onfocusin`/`onfocusout`; React's input `onChange` → `oninput`. A `focusout` fired while an editor unmounts never commits.
- **Timing:** React handlers see the last render; Svelte reads are live. Snapshot where the old value matters; use `flushSync`/`tick` where React relies on commit timing.
- **Styles:** Svelte doesn't add `px`; write units.
- **Hotkeys:** registered on the grid's elements with `createHotkeysAttachment`; ignore keys by checking the target, never `stopPropagation`.
- **Portals:** menus, popovers, dialogs and the drag preview move into the grid's own portal element (inside the root, so theme variables apply).
- **SSR:** no DOM, storage or fetch while rendering on the server; browser-only state waits for mount so hydration matches.
- Every UI string goes in the locale (`GridLocale` + `en`), never hard-coded. Accessible names use the locale too.
- New behaviour is opt-in, and disabled features render nothing extra. Built-in columns use ids starting with `__` or `dg-tree`; skip them with `isSystemColumn`.
- Callbacks stored in column meta or props that users write with narrower types use `BivariantFn`.
- Development-only warnings go through `@gridwise/core`'s `warnOnce` (`useWarnOnce` in `core/warnOnce.svelte.ts` for components), prefixed `[svelte-gridwise]`; messages in copied React modules keep `[GridWise]` (D23).
- Comments explain *why*, not *what*. Keep JSDoc on everything in `types.ts` (the docs tables are generated from it).
- Commits: Conventional Commits, `type(scope): imperative lower-case summary`. Changesets: `minor` for features, `patch` for fixes, `major` for breaking changes (stable since 1.0.0), written for users.

## How features get built

1. **Read:** the React code, its tests, its docs page and the Vue version. List the behaviours and edge cases.
2. **Tests first:** port the tests with the same file and test names; watch them fail for the right reason.
3. **Implement.**
4. **Check:** run the full check and read the output; fix root causes.
5. **Compare** with React once more: defaults, disabled states, keyboard, ARIA, RTL, cleanup.
6. **Record:** update `FEATURE_PARITY.md` (tick only tested rows) and `DECISIONS.md`. Judgment calls go in the git-ignored ledger `.superpowers/sdd/<plan>/progress.md` as `Ruling: <what> — <why> — <cost if wrong>`.

## Architecture notes worth knowing

- **Data modes** in `createDataGrid`: client `data`; server `fetchPage` (infinite, `useInfiniteRows`); `dataSource` (Svelte Query adapter); tree data (`useTreeModel`, fed to TanStack via `data` + `getSubRows`); server grouping (`useServerGroups`, also via `data` + `getSubRows`, with `manualGrouping`). Server nodes (`{ __dgServer: 'group' | 'more' }`) are detected with `isServerNode`.
- **A group row** is either TanStack's (`row.getIsGrouped()`) or a server node. Always test with `grid.isGroupRow(row)`, never `getIsGrouped()` alone.
- **Expansion state** is shared by grouping, tree data and master-detail. `autoResetExpanded` is off so new data never collapses what the user opened.
- **Selection** is kept by row id (`useRowSelection`). Group rows stand for their leaf rows (`getRowIdsAt`, `groupLeafIds`).
- **Keyboard** navigation lives in `DataGrid.svelte` (`navigate`); configurable shortcuts are in `features/hotkeys/useGridHotkeys.ts`.
- **TanStack state** is read through `table.atoms.<slice>.get()` / `table.store.get()`; `createTable` syncs options in `$effect.pre`.
- **The virtualizer** is a Svelte store of a mutated object: derive `getVirtualItems()`, never `$derived($virtualizer)`; call `setOptions` from an effect that doesn't subscribe.

## Self-learning

This file is the project's memory. Keep it true:

- **When to add a lesson:** a test failed for a reason you didn't expect, a tool behaved surprisingly, CI broke, or the user corrected you. Add one dated line under Lessons learned. Do it in the same change as the fix.
- **When the user states a preference or rule** ("always…", "never…", "from now on…"), add it to Rules.
- **Keep it short.** Merge duplicates, delete lessons that no longer apply, one or two lines each.
- **Before starting work, skim Lessons learned** for anything that touches the area you're changing.

## Lessons learned

### This repo

- 2026-12-22: `@tanstack/svelte-hotkeys` 1.1 runs `@tanstack/hotkeys` 1.1, a major ahead of React's 0.47. `createHotkeys` listens on the document; element scoping is `createHotkeysAttachment`. Conflicts warn only for the same keys twice on one target (a rebound action), never across grids; pass `conflictBehavior: 'allow'`, as React does.
- 2026-12-22: `FlexRender` recognises `renderSnippet`/`renderComponent` results with `instanceof`, so two copies of `@tanstack/svelte-table` (app and library) break custom cells. Import them from one place.
- 2026-12-22: `@dnd-kit/svelte` 0.5.4 also depends on `@dnd-kit/state`; pin every dnd-kit package to the same exact version.
- 2026-12-22: `@dnd-kit/svelte`'s `DragDropProvider` starts with dnd-kit's default sensors and applies its `sensors`/`modifiers` props in an effect that runs after the sortables bound theirs, so Enter still lifts. Pass `manager={new DragDropManager({ sensors, modifiers })}` **and** the same props (without them its effect resets the manager to the defaults for later headers), and destroy that manager on unmount yourself (pinned in `tests/contracts/dnd.test.ts`).
- 2026-12-22: `$derived($virtualizer)` from `@tanstack/svelte-virtual` renders nothing: it keeps the first, unmeasured value and the store only re-emits the same object. Derive `$virtualizer.getVirtualItems()`; call `setOptions` on `get(virtualizer)` inside `untrack`, passing the scroll element too: it is only re-read there (`tests/contracts/virtualizer.test.ts`).
- 2026-12-22: Testing Library's `rerender` re-runs effects that read props even when only an unrelated prop changed, which hid a missed scroll-element swap. Trigger the change under test from inside the component (a button in the fixture).
- 2026-12-22: SvelteKit 3 reads no `svelte.config.js` (config goes in `sveltekit({...})` in `vite.config.ts`), replaces `$lib` with package.json subpath imports (`#lib`), and deprecates `alias`. mdsvex 1 is a Vite plugin (`templates.default` replaces `layout`). `@sveltejs/package` 4 writes `dist/src` + `dist/types` and needs Node ^24.22.
- 2026-12-22: Svelte 5.63 repairs hydration mismatches silently, even in dev. Check hydration by comparing the server HTML with the live DOM (`e2e/spikes/hydration.spec.ts`, D21).
- 2026-12-22: `svelte/server` `render()` is lazy (errors surface when `.body` is read), and a `<svelte:boundary>` renders `failed` on the server only if `render()` gets `transformError`.
- 2026-12-22: Docker Desktop on this WSL box may be stopped; start it before `pnpm test:e2e:docker`, and run `pnpm install --frozen-lockfile` on the host afterwards.
- 2026-12-22: zsh doesn't word-split an unquoted `$VAR`, so `for f in $FILES` runs once with the whole list (and `mkdir -p $(dirname $f)` made directories named like files). Loop over a file with `while read -r f`.
- 2026-12-22: The stylesheet's colours are `@theme inline`, so `--dg-*` references appear in `dist/styles.css` only where a utility uses them. Test the built CSS through rules that always ship (`.dg-root`, `.dg-cell`).
- 2026-12-22: jsdom lacks `getAnimations` and `IntersectionObserver`, which dnd-kit uses once a drag starts; stub them in dnd tests.
- 2026-12-22: `@tanstack/svelte-table` 9.3.5 keeps the table options in a deep `$state`: a plain `data` array reaches TanStack (and `getSubRows`, `row.original`) as proxies of the app's rows, so identity lookups fail silently (tree fillers were editable). Pass `data`/`columns` through `rawArray` and `state` through `rawRecord` (`core/raw.ts`, D26).
- 2026-12-22: An `$effect` whose synchronous body spreads and writes the same `$state` (`userState = { ...userState, ...loaded }`) loops (`effect_update_depth_exceeded`). Track only the real deps and `untrack` the body.
- 2026-12-22: An action called from an `$effect` subscribes that effect to everything the action reads (`version++` reads `version`), so it loops; React handlers never subscribe. Wrap mutating actions in `handler` (`core/getter.ts`) and keep read-only helpers tracked (D27).
- 2026-12-24: Svelte 5.63 compiles `dir={x}` to `set_attribute` plus `el.dir = el.dir`, so an unset `dir` still renders `dir=""`. Spread it (`{...(dir ? { dir } : {})}`), as `DataGrid.svelte` does.
- 2026-12-24: `{@const}` is deprecated in Svelte 5.63 runes mode (svelte-check fails on warnings). Use a declaration tag: `{const x = $derived(expr)}`.
- 2026-12-24: dnd-kit starts a keyboard drag asynchronously: right after Space the header isn't dragging yet. Assert a lift with `waitFor`, and wait as long before asserting that nothing lifted.
- 2026-12-24: svelte2tsx renames a generic `TData` to `TData_1` inside the type annotation of an `export const` in a generic component, so the shipped `.d.svelte.ts` names an unbound type and apps fail to type-check (only `test:pack` saw it). Export ref functions as `export function f(...): T` (`buildOutput.test.ts` pins it).
- 2026-12-24: Svelte delegates `onpointerdown`, `onclick`, `onkeydown` and friends to the root, so their `stopPropagation()` runs after native listeners on ancestors (dnd-kit's pointer sensor on the header): dragging the resize handle also lifted the column. Stop an event before a library sees it with a native listener (`addEventListener` in an attachment).
- 2026-12-24: Svelte removes a closing block's DOM by walking siblings from its first to its last node before attachments tear down, so a node an attachment moved elsewhere (a portal) takes everything between with it when it isn't alone in its block. Keep a portalled element the only node of its own `{#if}` (`components/Menu/portal.ts`).
- 2026-12-25: An attachment on an element inside a portalled one runs before the outer `portal` attachment moves the tree, and the move blurs whatever it focused (the shortcuts dialog's close button lost focus at once). Focus a portalled element's contents from an `$effect`, which runs after the attachments (`ShortcutsDialog.svelte`, `Popover.svelte`).
- 2026-12-24: The popover refocuses in `requestAnimationFrame`, so in tests a `userEvent.click` into one of its inputs right after opening loses focus to the first control a frame later. Wait one frame after opening (`openFilter` in `Filters.test.ts`).
- 2026-12-24: Hydration removes inputs' `value` attributes (keeping the property) in an idle task, so the first `<input>` on a docs page broke the server-vs-live HTML comparison. `e2e/spikes/hydration.spec.ts` drops input `value` attributes and compares the values separately.
- 2026-12-24: Svelte keeps the whitespace between a button's tags and its children, so a formatted `<button>\n  <span>…` has `textContent` ` Mine ` (React's JSX drops it), and twins comparing item text failed. Write children flush against the tags where text is compared (`MenuList.svelte`, `GroupCells.svelte`, `TreeCell.svelte`).
- 2026-12-24: The size build's `codeSplitting: false` inlined the lazy `import()` of the Excel writer, so the eager bundle grew 21 kB the moment export landed. Split chunks and count the entry plus its static imports (`size/build.mjs` renames them `eager-*`); lazy chunks get their own `.size-limit.json` line.
- 2026-12-24: `@tanstack/svelte-table` takes new state in an `$effect.pre`, so a ref call made right after a state change in the same handler (`views.apply` then `exportData`) read the old rows. Ref actions that apps chain commit with `flushSync` (skipped when `$effect.tracking()`, where Svelte forbids it), as React's `liveViews` does.
- 2026-12-24: Svelte removes a block's DOM before it runs the block's teardowns, so a flag set in `$effect` cleanup is still unset when Chrome blurs a focused input on removal. Defer the blur's work a microtask and check the flag then (`ViewsPanel.svelte`).
- 2026-12-24: `editing.getRangeContext()` reads the table untracked, so a `$derived` built on it (the fill handle's corner) never updated. UI deriveds read the focused cell, selection and row model themselves first (`useFillHandle.svelte.ts`).
- 2026-12-24: Two branches of an `{#if}` that both render the same component (`<Row>` with and without its detail) are two instances: switching re-creates it and its DOM, so a focused cell lost focus to `<body>` and the grid's keys stopped. Keep one instance and switch the prop (a snippet or `undefined`), as React's keyed element does.
- 2026-12-24: The row virtualizer scrolls with `element.scrollTo`, not `scrollTop`, and jsdom's `scrollTo` can't be assigned. Spy on it with `Object.defineProperty(el, 'scrollTo', { configurable: true, value: vi.fn() })` (`RowDragUi.test.ts`). It also clamps to `scrollHeight - clientHeight`, which is 0 in jsdom: stub both to see a non-zero offset (`PaginationUi.test.ts`).
- 2026-12-24: Apps compile our shipped `.svelte` files with their own Svelte, so the `svelte` peer minimum is set by the syntax we use, not by our dependencies: declaration tags made `^5.40.0` false (5.55 can't parse them). After adopting new template syntax, compile `dist/src` with the peer minimum (`packageManifest.test.ts` guards the tags).
- 2026-12-24: mdsvex 1 has its own parser, not unified: no remark/rehype plugins (`rehype-slug`, `@shikijs/rehype`). Use its options: `heading_ids: true`, `highlight` (a *synchronous* function, so `await createHighlighter` at the top of `vite.config.ts`), `links.base` for the base path, and `components` to replace `pre` (it gets `code`, `lang` and the highlighted `<pre>` as children).
- 2026-12-24: TypeScript 7 has no JS compiler API, so `apps/docs/scripts/generate-api.ts` imports `typescript5` (`npm:typescript@5.9.3`, as React). Its output `src/generated/api.json` is committed because CI typechecks before it builds; after changing `types.ts` run `pnpm --filter docs api` (`generateApi.test.ts` fails on a stale file).
- 2026-12-24: The docs' `@source` of the library generates none of the grid's `dg-*` colours (their `@theme` is in the library's `styles.css`), so grids on the site were unstyled until the root layout imported `@gridwise/svelte/styles.css`, as an app does. Examples get the site's light/dark mode, grid theme and direction from `ExampleFrame`'s `DataGridThemeProvider` (2026-12-25), as React's do; an example passes `colorMode` only for its own picker.
- 2026-12-24: A reduced-motion rule of `transition-duration: 0.01ms` on `*` turns on transitions for every property (the initial `transition-property` is `all`), so a theme switch repainted text a frame late and axe read light text on a dark page now and then. Use `transition: none` there (`app.css`). Axe's structural rules (`aria-required-children`, `listitem`) run in jsdom too: `AxeStructure.test.ts`.
- 2026-12-25: On an editable cell a printable key starts an edit (the body's capture listener runs before the hotkeys), so `?` there opens the editor, not the shortcuts dialog, as in React. An e2e that presses `?` needs a read-only cell.
- 2026-12-25: `mouseDown`/`mouseUp` set the focused cell (`data-focused`) but DOM focus moves only after a key, so a test that a key does *nothing* asserts `data-focused`, not `toHaveFocus()` (`Hotkeys.test.ts`, `enabled: false`).
- 2026-12-25: `svelte/server` escapes quotes in attribute values (`--dg-font: Roboto, &quot;Helvetica Neue&quot;`), so an SSR test comparing a style string must escape the expected value too (`ssr/theming.test.ts`). And a Tailwind variant no grid class uses leaves nothing in `dist/styles.css`: test it by compiling `src/styles.css` with `tailwindcss`'s `compile()` and a candidate (`stylesheet.test.ts`).
- 2026-12-25: In jsdom a keyboard drop of a group chip ends only sometimes: assert lifts with `aria-pressed` in `waitFor`, and leave drops to e2e (`I18n.test.ts`). After a keyboard drag ends, `isDragging` (so the markup's `aria-pressed`) clears a little before dnd-kit takes the next lift: wait two frames before lifting again. A marker locale (`⟦key⟧` for every string) plus a `MutationObserver` shows every key a state renders, announcements included.
- 2026-12-25: A component can't tell whether a `$bindable` prop is bound, and without `bind:` Svelte keeps a write to it as a local, deep-proxied override, so writing `config` and showing it broke React's controlled `config` (the grid showed changes the app never applied). Destructure the prop twice (`{ config = $bindable(), config: controlledConfig }`): write the first, read the second, which Svelte 5.63 compiles to a plain `$$props.config` read (no `prop()` signal). That is the parent's value in markup and with `mount()` given a plain props object; a `$state` props object passed to `mount()` gives the bindable `config` a setter, so the write lands in it and the grid shows it, as bound (`BindConfigMount.test.ts`, `DataGrid.svelte`, Q1).
- 2026-12-25: The docs header fetches npm downloads and GitHub stars on every page (`RepoLinks`, React's `header.spec`), and a 404 for a package npm has no stats for logs a console error. An e2e that fails on console errors calls `mockRepoStats(page)` (`e2e/helpers.ts`) in `beforeEach`; a test's `page.unrouteAll()` drops that mock too.
- 2026-12-25: `@dnd-kit/dom` fires a draggable's `dragover` onto itself in the same tick as `dragstart`, so a "moved to"/"is over" announcement replaced "Picked up" before the live region updated (React's `@dnd-kit/core` writes both, in separate renders). Skip the self-over right after a lift (`GroupPanel.svelte`, `HeaderDndContext.svelte`, D49). In e2e, record the live region's texts with `recordAnnouncements`/`announcements` (`e2e/helpers.ts`).
- 2026-12-25: `@dnd-kit/dom` 0.5.4's `Accessibility` plugin has a `debounce` option but no container (it appends to `document.body`), and it writes `aria-roledescription="draggable"` (unless one is set) and keeps `aria-grabbed` and `aria-pressed` on every handle, even when not dragging. The grid leaves it out: `DndAnnouncer` (`features/dnd/dndAccessibility.ts`) plus `DndLiveRegion.svelte` give React's instructions and live region (`DndDescribedBy-…`, `DndLiveRegion-…`) in the grid portal, and the sortables render `useSortable`'s attributes in markup (D14, `DndAccessibility.test.ts`).
- 2026-12-25: `@dnd-kit/dom`'s `KeyboardSensor` listens for keys on the document in the **capture** phase and prevents them, so mid-drag a header's own `onkeydown` sees `defaultPrevented` (React's `@dnd-kit/core` listens in the bubble phase, after React's handler). Code that must run before dnd-kit, as React's does, goes in a window capture listener, one per drag context (`features/dnd/dropKeys.ts`, used by `sortOnDrop` in `HeaderCell.svelte` for Enter on a lifted header).
- 2026-12-25: An arrow key on a header runs the grid's cell navigation too (the body hotkeys see it before dnd-kit's listener, in React as well), so mid keyboard drag focus moves to a body cell and a later Enter reaches the cell, not the header. jsdom hid it (focus follows in a frame); an e2e of Enter on a lifted header presses Space then Enter. And the drag contexts' live region mounts after hydration, as React's: `e2e/spikes/hydration.spec.ts` drops it before comparing.
- 2026-12-25: `warnOnce` remembers a message for the whole test file, so a test of a warning another test in the file already triggered sees no call. Call `resetWarnings()` (`@gridwise/core`) first.
- 2026-12-25: Tailwind decides what is a class, not a regex: `__unstable__loadDesignSystem(css).candidatesToCss(words)` (with the library's stylesheet, for the `dg-*` colours) returns `null` for words that aren't. `scripts/markup-parity.mjs` uses it to compare the markup's classes with React's recording, file by file (`markupParity.test.ts`; `pnpm check:drift --write` re-records React's). A Svelte component split out of a React file that holds several goes in its `PORTED_FROM`, or the test fails.
- 2026-12-25: CI runners have no git identity, so a test's `git commit` without `-c user.name=… -c user.email=…` fails silently there and passes locally (`coreDrift.test.ts`'s markup test saw no drift in CI). Commit through the test's `commitReact()`, and reproduce CI with `GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1`.
- 2026-12-25: A `pull_request` run triggered by github-actions[bot] (a Version Packages PR the bot opened) waits at `action_required` until someone approves it; a PR opened from the owner's account runs CI at once. So the repo keeps "Allow GitHub Actions to create and approve pull requests" off and the Version PR is opened by hand, as React and Vue do (user, 2026-12-25; `repoWiring.test.ts`, D18). changesets/action v2's outputs are kebab-case (`pr-number`), and a misspelt output is silently empty: read `action.yml` at the tag.
- 2026-12-26: The Version Packages PR deletes the changesets it releases, so a test that reads `.changeset/<name>.md` fails on that PR's CI (#40). A test about a release checks the changeset while it is pending and the CHANGELOG entry after (`readme.test.ts`).
- 2026-12-22: Shell `cd` drifts between commands: a heredoc meant for this repo once ran in `../react-gridwise`. Start every command that writes with `cd /home/cody/Development/Personal/gridwise/svelte-gridwise/...` (absolute), and check `git -C ../react-gridwise status` if in doubt.
- 2026-12-25: SvelteKit's static output differs from React's `seo-pages` in ways a string check sees: Svelte writes void tags as `…"/>` (React's template `… " />`), and adapter-static's fallback `404.html` is the bare shell with no head, so its noindex tag is added by wrapping the adapter (`vite.config.ts`). `$app/paths` in SvelteKit 3 has no `base`: strip `resolve('/')`.
- 2026-12-25: `test:pack` runs the package's `prepack`, which copies the root README over `packages/datagrid/README.md` (the npm page, git-ignored), so a README mutated to check a test leaves the npm copy mutated too: `cp README.md packages/datagrid/README.md` after restoring it. README code blocks are `readme-example:NAME` (type-checked and prerendered as kit-app pages) or `readme-check:NAME` (type-checked only, in kit-app's `src/lib`), and `readme.test.ts` fails on an unmarked one.
- 2026-12-25: `pnpm typecheck` and `pnpm test` are `pnpm -r`, so any workspace package with a `typecheck`/`test` script joins them, and CI typechecks before it builds. `examples/repro-template` imports the built library, so its `svelte-check` script is `check` and CI runs it after `pnpm build` (D50).

### Inherited from vue-gridwise (port traps that hold for any non-React port)

- 2026-12-14: A React handler closes over the `rows` of the last render; reading rows live sees a commit's result already. Snapshot what React's closure would hold, as the edit move handler does.
- 2026-12-14: Chrome fires `focusout` on a focused input the virtualizer removes. React's root listener never sees it; a listener on the element does. Ignore focusout during teardown, or scrolling commits the editor.
- 2026-12-14: dnd-kit's `OptimisticSortingPlugin` (a sortable default) moves DOM nodes during a drag. The framework owns those nodes: keep it out of the plugins and reorder through state on drop.
- 2026-12-14: dnd-kit renders a feedback clone of the dragged element and its own `role="status"` live region. Count dragged elements with `not.toHaveCount(0)` and don't locate a grid status by bare role.
- 2026-12-14: Never `preventDefault` a checkbox click to keep it controlled: the browser undoes the cancelled toggle *after* the framework's re-render. Re-sync `checked` after the update instead.
- 2026-12-14: A popover that mounts a tick after the triggering event and focuses only in `requestAnimationFrame` lets a key pressed straight away land on the cell. Focus on mount, then again in the frame.
- 2026-12-14: A function reading its arguments through a getter rebuilds the whole object per call. Cache it in a derived value before any per-row loop: row drag called it 80k times per lift and failed React's 400 ms speed twin.
- 2026-12-14: Effects that do first loads or storage reads must not run on the server, and a sync storage read while *hydrating* renders a different layout. Gate browser-only state on mount.
- 2026-12-14: `@playwright/test` must match the Docker image tag exactly (`1.65.2`).
- 2026-12-14: A filesystem test (reading `dist/`) needs `// @vitest-environment node`.
- 2026-12-14: Measure bundle size with `size-limit` itself, not a hand-rolled bundle (lazy chunks and unreplaced `NODE_ENV` overstate it).
- 2026-12-14: `changeset publish` runs on every push to `master` and publishes any non-private package not yet on npm; `docs` stays `"private": true`.
- 2026-12-14: A local `dist/` hides CI failures (package names resolve to `dist` through `exports`). Map the package names to `src` in each tsconfig, and before a release run CI's steps in a fresh clone.
- 2026-12-14: Docs pages fade in; an axe scan mid-fade reports colour-contrast failures. Scan with `page.emulateMedia({ reducedMotion: 'reduce' })`.
- 2026-12-15: pnpm 12 asks before a dependency installs agent `skills` (`svelte-table`, `svelte-hotkeys` ship them). Deny them under `permissions` in `pnpm-workspace.yaml`.
- 2026-12-17: A derived value that reads every option returns a new array whenever *any* prop changes, and inline props are new every render: an app rendering `ref.views.state` looped forever. Derive lists from the one option they need.

### Inherited from react-gridwise (each one is a parity trap)

- 2026-12-10: TanStack keys groups by `` `${value}` ``, so `null` becomes the text `"null"`. Normalise in `getGroupingValue` (blanks → `''`), not in the label.
- 2026-12-10: TanStack's `autoResetExpanded` collapses every row when `data` changes, which closed server groups as soon as their rows loaded. It's now `false` grid-wide.
- 2026-12-10: Server group nodes aren't `getIsGrouped()`. Keyboard handling silently ignored them until it switched to `grid.isGroupRow`.
- 2026-12-10: Export used only visible rows, so collapsed groups exported nothing. When grouped, export a collapsed group's leaf rows.
- 2026-12-10: Typing a prop as `FetchGroups` (`unknown` cursor) rejects a `FetchGroups<number>`. Function props users write with typed cursors need `BivariantFn` (`fetchGroups` and `fetchPage` both use it now).
- 2026-12-10: In Python edit scripts, `open(p,'w').write(open(p).read())` truncates the file before reading it, and wiped `useDataGrid.ts` once. Read first, then write.
- 2026-12-10: Server group path keys are `JSON.stringify(path)`, because joining with a separator made a blank key `''` collide with the top level. Row ids therefore contain quotes: build CSS selectors with `CSS.escape` in code and `JSON.stringify(id)` in Playwright.
- 2026-12-10: Server loading is render-driven: a group's placeholder row (`GroupStatusRow`) fetches when it mounts. Never fetch every opened node in an effect, or "Expand all" downloads the whole server.
- 2026-12-10: Per-row hot paths (checkbox `checkState` runs for every visible row on every render) must be O(1). Use id maps, not `rows.find`.
- 2026-12-10: Export and copy must use "data rows in display order" (`dataRowsInOrder` in `DataGrid.tsx`), never the rendered rows: collapsed groups hide selected rows.
- 2026-12-10: The headless bundle was at 34.56 / 35 kB before server grouping. Check `size` early when adding to `useDataGrid`.
- 2026-12-10: Renamed `@normanaranez/react-datagrid` to `@normanaranez/react-gridwise` (repo `normanaranez/react-gridwise`). The old npm package stops at 0.2.0. `package.json` `repository` must match the GitHub repo, or the provenance check fails when publishing. The docs base path comes from the repo name (`DOCS_BASE` in `docs.yml`).
- 2026-12-11: `pnpm test:e2e:docker` relinks `node_modules` to the container's store (`/work/...`), so a later host `pnpm add` fails with `ERR_PNPM_UNEXPECTED_STORE`. Run `pnpm install --frozen-lockfile` on the host first.
- 2026-12-11: Undo and redo test keys must press Ctrl *or* Meta, not both: TanStack hotkeys match modifiers exactly, so `{ ctrlKey: true, metaKey: true }` fires nothing.
- 2026-12-11: Tree data aggregates read leaf rows through their own reader, so wrapping a column's accessor (the edit overlay) didn't reach parent totals. A wrapper that changes values must hand the tree accessor a leaf reader (`SET_LEAF_READER`).
- 2026-12-11: `ref.expandAll()` opened only tree data until 0.6; it now opens row groups too.
- 2026-12-11: In jsdom, keys and paste fired on the grid have the grid as target; in a real browser the target can be an element inside the cell. Filter grid key/paste listeners by "not an editor or control", never by exact target, and keep an e2e for real paste.
- 2026-12-11: Column filter values are objects (`{ kind: 'text', op: 'equals', value }`); a bare string filters nothing.
- 2026-12-11: `vite preview` answers unknown paths with `index.html` and a 200, so an e2e check that a static file exists must also assert the content type isn't `text/html`.
- 2026-12-11: `@tanstack/react-hotkeys` registers with `afterDelegatedHandlers: true`, so grid shortcuts listen on the **document**. A React `stopPropagation` anywhere above a grid (a detail panel) silences that grid's shortcuts. Ignore keys by checking the target (`run` in `useGridHotkeys`, `isGridTarget`), never by stopping them.
- 2026-12-11: ARIA allows `aria-expanded` on a row only in a `treegrid`, and a row may only contain cells. Detail panels put `aria-expanded` on the expand button and sit in a spanning `gridcell`; axe catches both.
- 2026-12-11: Tests silence `console.log`. For a throwaway probe, write to `process.stderr`.
- 2026-12-11: `sanitizeConfig` stamps `schemaVersion`, so anything comparing configs (`configsEqual`, views' "modified") must ignore it, and a stored config (view, import, storage) must go through `upgradeSchema` *before* it is merged with the current one, or it inherits the current version and skips its migrations.
- 2026-12-11: `closest('[data-dg-detail]')` also finds an *outer* grid's panel around a nested grid. Bound such checks to this grid or row (`rowEl.contains(panel)`).
- 2026-12-11: With `expanded === true` ("Expand all") TanStack's `row.toggleExpanded()` treats every row as open, so it can't open a last-level server group. Toggle group rows with `toggleGroupRow` (`features/grouping/toggleGroup.ts`); server grouping overrides `getIsRowExpanded`.
- 2026-12-11: Undo must decide "row is gone" from the data source, not the row model: rows in closed groups or hidden by a tree filter aren't in the model but still exist (`getSourceRow`).
- 2026-12-11: Every way a config comes in (storage, views, import, `initialConfig`, `setConfig`) runs `upgradeSchema` first, so library migrations must be no-ops on configs already current (pinned in `config.test.ts`).
- 2026-12-11: A `null` cell never matches a number filter that has a value, whatever the op. Test filter behaviour with a row the filter should remove, not a blank one.
- 2026-12-11: TanStack's `row.toggleExpanded` ignores `getIsRowExpanded`. To change a row method, add a feature after `rowExpandingFeature` that wraps the prototype (`serverGroupExpandingFeature`); spread it in after `tableFeatures()`, which rejects unknown keys.
- 2026-12-11: Compare server cursors by value (`sameCursor`), never `Object.is`: servers rebuild object cursors on every response. A test of a would-be infinite request loop must cap its mock's calls and throw, or the worker dies out of memory instead of failing.
- 2026-12-14: Row virtualizer offsets start *below* the in-flow sticky top stack (header + pinned top rows), so `scrollToIndex` aligning to the end needs `scrollPaddingEnd` = top stack + bottom stack, measured (`useStickyStacks`), not row-height multiples (borders). Host Playwright lacks system libs here; only `pnpm test:e2e:docker` runs.
- 2026-12-14: The live region (`Announcer`) renders only when something announces (editable columns, `rowDrag`). A new feature that announces must make sure it's rendered, or its messages vanish silently.
- 2026-12-14: A control inside a cell that handles its own keys (the row-drag grip) must be skipped in `useGridHotkeys`' `run` by target (`[data-dg-drag-handle]`), or Space and the arrows also select rows and move focus.
- 2026-12-14: `page.mouse` works in viewport coordinates: for an example below the fold, `scrollIntoViewIfNeeded` the grid *and* the row before dragging, or the mouse lands on nothing and the test fails with no drag at all.
- 2026-12-14: Moved `@normanaranez/react-gridwise` to `@gridwise/react` (npm org `gridwise`) so `@gridwise/vue` and `@gridwise/svelte` can follow. The old package stops at 1.3.0 (deprecate it with `npm deprecate`). The GitHub repo and docs URL did not change: replace only the package name, never `normanaranez/react-gridwise` in URLs.
- 2026-12-14: Visual snapshots allow a 1% pixel diff, so a small new control (the toolbar's Views button) passes against stale baselines, and `--update-snapshots` rewrites only failing ones. After a UI change, re-record with `pnpm test:e2e:docker e2e/visual.spec.ts --update-snapshots=all` and look at the images.
- 2026-12-15: Anything a grid always renders must not be a named landmark: the docs home page has several grids, and identical "Columns" landmarks fail axe's `landmark-unique` (only Vue's whole-page `site.spec` scan caught it). The sidebar is `complementary` only while a panel is open.
- 2026-12-16: The visual snapshots render docs examples, so a docs-only change to a shared file (`apps/docs/src/examples/toolbar.ts`) changes every baseline while staying under the 1% tolerance. Re-record after any change to shared example files too, not only after library UI changes.
- 2026-12-16: A popover that focused itself only in `requestAnimationFrame` lost a key pressed straight after opening (Escape after a right-click stayed on the cell; `cell-menu.spec` failed 3 in 10). Focus on open, then again in the frame.
- 2026-12-16: Row hover and selected-row highlights never showed on data rows: the rules painted the row's wrapper, under the regions' opaque `bg-dg-bg`. Cells now paint them (`styles.css`). Check a highlight with a computed-style e2e, not by reading the CSS.
- 2026-12-16: A colour using an undefined variable (`var(--dg-header)`; the token is `--dg-header-bg`) computes to transparent without any error. An e2e for a colour must assert it isn't `rgba(0, 0, 0, 0)`, not only that it differs from a neighbour.
- 2026-12-16: `git stash push <untracked file>` fails, and a `git stash pop` chained after it with `;` pops an older stash instead. Never chain a pop after a push that can fail; toggle a test with `sed` and undo it.
- 2026-12-17: A parent that calls a ref action and re-renders in the same batch renders *before* the grid commits, so it reads the old ref (the docs example's "Save view" showed nothing). Ref state that app controls read must be live (getters on a latest-value ref) and its actions commit at once (`flushSync`), as `ref.views` does.
- 2026-12-17: Playwright's `locator.isVisible()` never waits (its `timeout` is ignored), so `master-detail.spec` decided "no nested grid" before the 300 ms orders loaded and failed under load. Wait for the loading state to end (`expect(…).toHaveCount(0)`), then count. And anything painted on `bg-dg-header` takes `text-dg-header-text`, never `text-dg-muted` (the sidebar strip was unreadable on dark headers; `sidebar-strip.spec` checks contrast).
- 2026-12-17: Playwright's headless Chromium hides scrollbars (`--hide-scrollbars`), so they take no room and scrollbar-width bugs pass every test. Turn the flag off per file (`test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })`, top level only), as `fit-scrollbars.spec` does. `fitColumns` grids keep `scrollbar-gutter: stable` so the fit can't loop with the scrollbars.
- 2026-12-17: `clientWidth` rounds to whole pixels, sometimes up: at 150% display scale (4K Windows) a 17.33px scrollbar leaves 1857.35px that it calls 1858, and `fitColumns` overflowed by a fraction, which Windows Chrome shows as a scrollbar (headless Linux doesn't). Fit to the floor of a block child's width (`innerWidth`); emulate with `deviceScaleFactor: 1.5` and a `::-webkit-scrollbar` of 17.33px.
- 2026-12-21: GitHub Pages serves an SPA's deep links through 404.html with status 404, so Google indexed only the home page. The docs build writes `<slug>.html` per route (`apps/docs/scripts/seo-pages.ts`), which Pages serves at `/<slug>` with 200 (`<slug>/index.html` would 301 to a trailing slash), and the deploy prerenders their content (`pnpm --filter docs prerender`). A project site's robots.txt is ignored (only the host root's counts), so the sitemap is submitted in Search Console.
- 2026-12-21: `createBrowserRouter` reads the URL when it is created, so a URL rewrite in `main.tsx` (the `.html` cleanup) must run before it, or the first page is "Page not found".
- 2026-12-26: A nested grid sits inside the outer grid's scroll element and may reuse its row ids. Look rows up with `ownElement` (`components/ownElement.ts`), never `scrollRef.querySelector('[data-row-id=…]')`.
- 2026-12-26: TanStack Pacer cancels pending calls on unmount. For a write that must not be lost, pass `onUnmount: (d) => d.flush()`.
- Earlier: CI e2e runs in `mcr.microsoft.com/playwright:v1.65.2-noble`; the image has no corepack, so the script installs pnpm with `npm i -g --prefix /tmp/pnpm`. Re-record visual baselines only inside that image.
- Earlier: changesets/action v2 renamed its inputs; npm publish from CI needs a token that can bypass 2FA; GitHub Pages must use "GitHub Actions" as its source (the Jekyll build fails).
- Earlier: `pkill` patterns can match and kill the shell running them. Stop processes by PID.
- 2026-12-30: After a dependency upgrade, Vitest can keep using the old version: its transform cache (`node_modules/.vitest-cache`) stores resolved paths, so `@gridwise/core` was loaded twice and tests on symbols, `SCHEMA` and warnings failed. Run `pnpm exec vitest --clearCache` in `packages/datagrid` after changing a version.
