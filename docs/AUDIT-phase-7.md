# Phase 7 parity audit: `@gridwise/svelte` vs `@gridwise/react` 4.7.1

Audited on 2026-12-25 against svelte-gridwise `master` at `cbcc7a5`, react-gridwise at `aed373c` (4.7.1), by an
independent auditor. Nothing in either repo was changed apart from adding this file.

## Verdict

**Not ready for 1.0.0 yet, but close.** The port is unusually faithful:

- The public types, locale, stylesheet, CSS variables, `data-*` attributes, `classNames` slots, hotkey defaults,
  prop defaults and every pure logic module are identical to React's apart from imports.
- Every one of React's 914 uniquely named tests has a Svelte twin with the same name. None of the twins has fewer
  `expect` calls than its React original.
- All 1361 unit tests pass locally, and CI's e2e job (247 Playwright tests) passed on `cbcc7a5`.

What stands in the way:

1. **One blocker.** The built-in columns (checkbox, expand, drag grip) come in the **reverse order** of React's. A code
   comment claims the order is React's. No test catches it.
2. **One real bug.** The set filter's "(Select all)" checkbox can show ticked when nothing is selected. Confirmed by
   running it.
3. **The parity inventory still has 24 rows that aren't ☑** (6 ☐, 18 ◐), and the README still calls the package an
   "early release". Several of those rows are stale, and some are real test gaps. Both documents have to be brought up
   to date before a 1.0.0 claim is true.

The first two are small fixes. Every other difference I found is either written up in `DECISIONS.md`, or is a minor
improvement over React that isn't written up (listed below).

## Method

**Step 1: an inventory from React alone.** Before opening `FEATURE_PARITY.md`, `DECISIONS.md` or the README, I built
an inventory from React's own sources. It is at `/tmp/claude-1000/s/389160291831/scratchpad/react_inventory.md`
(scratch; it may not survive a reboot). Its sources:

- the members of every interface in `types.ts`;
- the entry exports;
- prop defaults;
- the en locale keys;
- CSS variables, `data-*` attributes and `classNames` slots;
- default hotkeys;
- the feature folders;
- the docs pages;
- the names of every test in `tests/` and `e2e/`.

**Step 2: checks against the Svelte code.** Most comparisons were done with scripts:

- interface members parsed out of both `types.ts` files;
- the non-comment code of `types.ts` diffed;
- the sets of locale keys, `--dg-*` variables, `data-*` attributes, `dg-*` tokens and `classNames.*` usages diffed;
- every copied module diffed;
- the `??` defaults extracted from both sides;
- test names matched, and `expect(` calls counted per matched test;
- docs page slugs and example names diffed.

Three sub-audits then read every component and hook pair on both sides in full:

- the root (`DataGrid`, `useDataGrid`, `GridContext`);
- `src/components/`;
- `src/features/` with the query adapter.

I re-checked their key findings myself. I ran two findings in jsdom with throwaway tests under the scratch directory,
not in the repo.

**Step 3: only then** did I read `FEATURE_PARITY.md`, `DECISIONS.md` and the README, and compare them with the above.

**What I could not verify:**

- **Pixels.** The Svelte visual snapshots are the port's own (none is byte-identical to React's 12), so visual parity
  rests on the port's screenshots, not a comparison with React.
- **Real-browser screen-reader output** for the dnd-kit differences.
- **React's side of finding S3** (Enter during a keyboard column drag) was established by reading the code, not by
  running it.

## Gaps

### Blocker

#### B1. The built-in columns are in the reverse order

- **React:** `packages/datagrid/src/DataGrid.tsx:140-147` builds them as **drag grip → detail expand → selection
  checkbox**.
- **Svelte:** `packages/datagrid/src/DataGrid.svelte:170-176` builds them as **checkbox → expand → grip**. The comment
  on line 169 says "React builds them here, in this order".
- **Why the order matters:** both `useDataGrid` files put `systemIds` first in the column order and in the start
  pinning, in this order, and never sort it (React `core/useDataGrid.ts:582-586`, Svelte
  `core/useDataGrid.svelte.ts:573-575`).
- **Confirmed by running it:** a Svelte grid with `rowDrag`, `selectionMode: 'multiple'` and `renderDetail` renders
  its header and row cells as `__select__, __expand__, __drag__, name`. React renders `__drag__, __expand__,
  __select__, name`.
- **What users see:** any grid that combines row drag, checkboxes or master-detail lays out its leading columns
  differently from React (and from the React docs and screenshots). Because the order differs:
  - `aria-colindex` differs;
  - the first keyboard stop differs;
  - the pinned start area looks different.
- **Not documented:** no `DECISIONS.md` entry covers it. D39 only explains why the expand column is derived from a
  boolean.
- **Not tested:** `FEATURE_PARITY.md` marks `rowDrag`, `checkboxSelection` and `renderDetail` ☑ (lines 125, 142,
  186), but no test combines two system columns and checks their order.
- **Fix:** swap the three `push` lines, and add a twin-style test that pins the order.

### Should-fix

#### S1. The set filter's "(Select all)" can stay ticked after a click that changes nothing

- **React:** `features/filter/filters/SetFilter.tsx:66-74` uses a controlled `checked={allShownSelected}`, so React
  puts the box back after the click.
- **Svelte:** `features/filter/filters/SetFilter.svelte:84` is
  `<input type="checkbox" checked={allShownSelected} onchange={toggleShown} />`. When the click doesn't change
  `allShownSelected`, Svelte never writes to the DOM, so the browser's toggled state stays.
- **Confirmed in jsdom:**
  1. Open the City filter.
  2. Search `zzzz`, so no values are shown and "(Select all)" is unticked.
  3. Click "(Select all)".
  4. The box is now **ticked**, although the selection hasn't changed. React shows it unticked.
- **Already solved elsewhere:** every other controlled checkbox in the port re-syncs after the click, as React's
  controlled inputs do:
  - `Checkbox.svelte`;
  - `SidebarTreeItem.svelte:87-91`;
  - `Cell.svelte:139-145` (with the comment "Vue's lesson").
  This one was missed.
- **Parity doc:** `FEATURE_PARITY.md:746` and the Filtering row at `:642` are ☑.

#### S2. The parity inventory and the README aren't in a 1.0.0 state

`FEATURE_PARITY.md` still has 6 ☐ and 18 ◐ rows. Some are stale bookkeeping:

- **`:318`, `:342`, `:350`, `:355`, `:363`** (`columnIndex`, `cyclePin`, `setSorting`, `resetColumn`, `error`) all say
  "covered by the Phase 4 component twins". Tests now reference each of them, so these rows can be ticked once the
  covering tests are named.
- **`:670` (Portals):** says "drag preview with 12", but group 12 is done (D40).

Others are genuine coverage gaps:

- **`:556-560` (class strings, component classes, `data-dg-*` and state attributes):**
  - My script diffs show the source sets **match exactly**: 15/15 `data-dg-*`, 35/35 `data-*`, 71/71 `dg-*` tokens,
    and 197 markup class tokens with no real difference.
  - No Svelte test pins this. The README's "Known limits" admits as much.
  - Turning these diffs into a test (as `check:drift` does for logic) would close all four rows.
- **`:638` (Data modes):** that `manualSorting`/`manualFiltering` default to true for server data is untested.
  - The code matches React (`useDataGrid.svelte.ts` against React `core/useDataGrid.ts:261-262`).
  - `PublicProps.test.ts:141-153` tests only the explicit props.
- **`:640`:** skeleton rows while more rows load have "no assertion yet".
- **`:675` (dev warnings):** "pagination with group 14". A `pagination … ignored` test exists, so this row is stale
  too.

The README also needs updating:

- `README.md:14-17` says "early release (0.x)" and "not every detail of the parity is tested yet".
- `README.md:182-201`, under "Known limits", says sidebar pointer drags aren't browser-tested and lists the parity
  checks above.

**For 1.0.0, either close these rows or state them as known limits that 1.0.0 accepts.** As it stands, a 1.0.0
release would contradict the project's own inventory, whose rule 12 ticks a row only when a test covers it.

### Minor

- **M1. Enter during a keyboard column drag.**
  - React `components/Header/HeaderCell.tsx:62-69` passes the key to dnd-kit first, then calls `toggleSorting` on
    Enter. dnd-kit's own Enter (drop) listener is on the document, so in React, Enter on a lifted header both drops it
    and flips its sort. That is established by reading the code, not by running it.
  - Svelte `components/Header/HeaderCell.svelte:94-97` returns early while dragging (comment: "Enter drops it, not
    sorts").
  - React's behaviour is probably a React bug, and Svelte's is the better one, but it is a difference.
  - D14 only says "Enter keeps sorting", which doesn't cover this case. It needs a DECISIONS line.
- **M2. dnd-kit's ARIA on the drag handles differs from React's.**
  - **Sidebar column grip** (`components/Sidebar/SidebarTreeItem.svelte:69-77`): `aria-roledescription="draggable"`,
    and `aria-pressed="false"` / `aria-grabbed="false"` at all times. React's `useSortable` gives
    `aria-roledescription="sortable"`, with `aria-pressed` only while dragging (`SidebarTree.tsx:62-69`).
  - **Group chips and column headers:** they gain the deprecated `aria-grabbed`.
  - D14 lists the attributes dnd-kit sets, but not that the sidebar grip's role description becomes "draggable", nor
    that it is announced as a toggle button.
- **M3. Group chips don't reflow while dragging.**
  - React `features/grouping/GroupPanel.tsx:47-56,152` uses `useSortable` transforms, so the other chips slide aside.
  - Svelte `features/grouping/GroupChip.svelte:211-232` shows a ring on the target chip instead.
  - The drop result is the same. D14 explains why `OptimisticSortingPlugin` is off, but not this visible consequence.
- **M4. The warning text differs from React's.** Svelte's `sidebarToggle` warning says "Use openSidebar()"
  (`DataGrid.svelte:159`) where React says "ref.openSidebar()" (`DataGrid.tsx:134`). This is consistent with D17/D2,
  and cosmetic.
- **M5. The end of the root renders in a different DOM order.**
  - React `DataGrid.tsx:1152-1156`: announcer, portal, shortcuts dialog, cell menu (only while open), drag preview.
  - Svelte `DataGrid.svelte:1366-1370`: announcer, drag preview, portal, shortcuts dialog, cell menu (always mounted,
    empty while closed).
  - Invisible unless an app's CSS uses sibling selectors.

## Intentional-looking differences with no `DECISIONS.md` entry

Each of these is defensible, and each needs one line in DECISIONS (or a code comment that names a D-number):

1. **The order of the built-in columns.** This is B1. It isn't intentional: it's a bug, but it is undocumented.
2. **A detail panel's error boundary resets when the row changes.** `features/detail/DetailRow.svelte:84` passes
   `resetKey={row.id}`; React `DetailRow.tsx:167` passes no reset key. A failed panel retries when it is reused for
   another row.
3. **`hydrated` and the views' "loaded" flag are live when `storage` is added after mount.**
   - Svelte `features/persistence/useGridConfig.svelte.ts:265` and `features/persistence/views.svelte.ts:90`.
   - React fixes both at mount (`useGridConfig.ts:87`, `views.ts:115`).
   - So when `storage` is added later, Svelte reports `hydrated` false until the load finishes, and waits for the load
     before writing views. React may write views before it has loaded them.
4. **Enter on a lifted header drops without sorting.** This is M1.
5. **The `toolbar` snippet and the dev warnings.** I have no further undocumented differences here:
   - the snippet when `showToolbar={false}` is D31;
   - `esm-env` `DEV` for warnings (so none in production builds) is D43;
   - the prefix is D17.

These are documented, and the justification reads as sufficient:

| Topic | Entry |
| --- | --- |
| `bind:config` | Q1 |
| Snippets in place of render props | D5 |
| Overlays wrapped in `row` > `gridcell`, the skeleton `aria-hidden`, plain `<ul>`s in the sidebar tree | D45: `axe` fails React's structures |
| No `role="region"` on the row-groups section | D37 |
| dnd-kit's live region in `<body>` with a 500 ms debounce (React puts it in the grid's portal) | D14, D49 |
| Turning `rowDrag` off mid-drag ends the drag | D40 |
| Editor commits on blur a microtask later | D36 |
| Selection actions read live state | Phase 0 note, `DECISIONS.md:65` |

**One justification is weak: D14/D49, the live region in `document.body`.** It is justified only by the library
(`@dnd-kit/dom` 0.5.4 has no `container` option). For a grid inside an `aria-modal` dialog or a shadow root,
screen readers may miss the drag announcements, which works against the a11y parity a 1.0.0 claims. Two options:

- note it in the README's Known limits;
- move the region in a `dragstart` handler.

## Missing test twins

**None by name.** All 914 unique test names in React `packages/datagrid/tests` and `e2e` occur in Svelte. Two match
only after normalising:

- `RowDrag.test.ts:141` uses `"…row's grip…"` where React has `'…row\'s grip…'`;
- `e2e/frameworks.spec.ts:71` "getting started points React, Vue and Angular users…" widens React's "…Vue and Angular…"
  (`e2e/frameworks.spec.ts:68`), because the Svelte site has one more framework to point to.

**None weakened, as far as a count can show.** No twin has fewer `expect(` calls than its React original. Neither
suite has `.skip`, `.only`, `.todo` or `.fixme`.

**Missing tests for differences the port introduced (or should have):**

- The order of the built-in columns (B1).
- The SetFilter "(Select all)" re-sync (S1).
- The ☐/◐ rows listed in S2.

## Verified as matching

| Area | Result |
| --- | --- |
| `types.ts` | 29 exported interfaces/types member-identical, including all 87 `DataGridProps`, 31 `DataGridRef` and 25 `GridColumnMeta` members. The non-comment code differs only where React node types became snippets or `Component`, and React events became DOM `MouseEvent` |
| Entries | `index.ts`, `headless.ts` and `publicTypes.ts` export the same names. `useDataGrid` is renamed to `createDataGrid` (D1); `FlexRender`, `renderSnippet` and `renderComponent` are added |
| Query adapter | `svelte-query` matches `react-query` in logic (`createGridInfiniteQuery`, D1) |
| Ref | 31/31 members exported from `DataGrid.svelte`; the method bodies match (sub-audit) |
| Prop defaults | All match: `overscan` 8, `columnOverscan` 2, `loadMoreThreshold` 10, `height` 480, `width` `'100%'`, page sizes `[10,25,50,100]`, pagination size 25, `detailExpandMode` `'multiple'`, `groupPanelHeight` 40, export `fileName`/`includeHeaders`/`scope`, `groupDefaultExpanded` 0, among others |
| Locale | `en.ts` is identical |
| Styling | `styles.css` identical apart from the header comment. 30/30 `--dg-*` names, 15/15 `data-dg-*`, 35/35 `data-*` and 71/71 `dg-*` tokens; 16/16 `classNames` slots used |
| Hotkeys | 18/18 default bindings identical. The navigation table, the body-only action set, `ignoreInputs` and `conflictBehavior` are the same |
| Pure modules | 37 copied modules (columns, filters, export, fill, paste, grouping, tree, persistence, clipboard, range, drop slots, tokens, 7 presets) byte-identical apart from imports |
| Docs | 46/46 pages at React's slugs; the three spike routes 404 unless `VITE_DOCS_SPIKES=1`. 65/65 examples, with `InfiniteReactQuery` renamed to `InfiniteSvelteQuery` |
| Tests | 117 files and 1361 tests pass locally (`vitest run`). CI `51730147962` on `cbcc7a5`: check ✓, e2e ✓ (247 passed) |
| Package | `exports` mirror React's (`.`, `./headless`, `./svelte-query`, `./styles.css`, `./package.json`) with `svelte` conditions |
| Peers | `svelte ^5.56.0` and optional `@tanstack/svelte-query >=6`, pinned by `packageManifest.test.ts` (5.56 justified by declaration tags) |
| Pack | `npm pack --dry-run --ignore-scripts`: 288 files, 212 kB |
| README | The package README is identical to the root README |

**Package notes for the release:**

- The version is still `0.2.0`.
- `@dnd-kit/*` is pinned to exactly `0.5.4`, and `@tanstack/svelte-pacer` is `^0.2.0`. Both are pre-1.0
  dependencies underneath a 1.0.0, which is worth saying in the versioning docs.
- The local `dist/` was built before the head commit. `prepublishOnly` rebuilds it, so this is harmless.

## Resolution

Fixed on `feat/phase-7-audit-fixes` (2026-12-25). Each finding is either fixed, with the commit and the test that
fails without the fix, or decided, with its `DECISIONS.md` entry.

| Finding | Outcome | Commit | Test or entry |
| --- | --- | --- | --- |
| B1. Built-in column order | Fixed: drag grip, detail expand, checkbox, as React | `b1f6a63` | `SystemColumns.test.ts` "built-in columns come in React's order…" |
| S1. SetFilter "(Select all)" re-sync | Fixed: the box re-syncs after the click | `b1f6a63` | `Filters.test.ts` "\"(Select all)\" stays unticked when the search matches nothing and it is clicked" |
| S2. Class strings and `data-dg-*` attributes (`:556-560`) | Fixed: React's markup is recorded per folder at the pin (`scripts/react-markup.json`), and `pnpm check:drift` fails when React's changes | `c22baf4` | `markupParity.test.ts`, `coreDrift.test.ts` "the markup recording", `buildOutput.test.ts` "ships a rule for every Tailwind class the markup uses" |
| S2. Server data sorts and filters on the server by default (`:638`) | Tested | `c22baf4` | `PublicProps.test.ts` "server data sorts and filters on the server by default" |
| S2. Skeleton rows while more rows load (`:640`) | Tested | `c22baf4` | `PublicProps.test.ts` "skeleton rows follow the loaded rows while more rows load", "fetchPage shows the skeleton rows and \"Loading more\"…", "the first-page skeleton draws at most 12 columns" |
| S2. Headless rows (`:318`, `:342`, `:350`, `:355`, `:363`) | Tested | `c22baf4` | `HeadlessMembers.test.ts` |
| S2. Portals (`:670`) and dev warnings (`:675`) | Tested | `c22baf4` | `Menus.test.ts` "menus render in the portal", `RowDrag.test.ts` (preview in the portal), `Pagination.test.ts` "pagination with dataSource" warning |
| S2. The other ☐/◐ library rows | Re-verified: each ticked row names its test in `FEATURE_PARITY.md` | `c22baf4`, `92598c8` | `FEATURE_PARITY.md` |
| M1. Enter on a lifted header | Fixed: Enter sorts and drops it, as React's handler runs before dnd-kit's | `92598c8`, the closing `docs:` commit (e2e) | `ColumnDrag.test.ts` and `e2e/grid.spec.ts` "Enter on a picked-up header drops it and sorts it, as in React" |
| M2. dnd-kit's ARIA on the handles | Fixed: `useSortable`'s attributes in markup (`role`, `aria-disabled`, `aria-roledescription="sortable"`, `aria-describedby`, `aria-pressed` only while dragged) | `92598c8` | `DndAccessibility.test.ts` |
| M3. Items don't slide aside while dragging | Decided: `@dnd-kit/dom` measures droppables through transforms | `c22baf4` | D51; README Known limits |
| M4. The `sidebarToggle` warning text | Fixed: React's text | `92598c8` | `Sidebar.test.ts` "warns once that it does nothing" |
| M5. The end of the root's DOM order | Fixed: React's order | `92598c8` | `DataGrid.test.ts` "the root ends with the footer, the announcer and the portal element" |
| D14/D49. Live region in `document.body`, 500 ms debounce | Fixed: React's instructions (`DndDescribedBy-…`) and live region (`DndLiveRegion-…`) in the grid portal, announced at once | `92598c8` | `DndAccessibility.test.ts`; D14, D49 updated |
| Undocumented 2. The detail panel's `resetKey` | Fixed: removed, as React passes none (rows are keyed by id, so it never changed) | `92598c8` | No observable behaviour to test (ledger ruling) |
| Undocumented 3. `hydrated` live after storage is added | Fixed: fixed at its first read, as React's `useState(!storage)` | `92598c8` | `useGridConfig.test.ts` "storage added after mount loads, and hydrated stays true…" |
| Undocumented 3. The views' "loaded" flag | Decided: views wait for their stored list, so nothing is written over it | `92598c8` | D52; `views.test.ts` "storage added after mount: nothing is written before its stored views load" |
| Missing e2e: sidebar pointer drag, cross-pin-zone drop | Tested in a real browser | `92598c8`, the closing `docs:` commit | `e2e/grid.spec.ts` "column drags across the grid" |

**Still open:** one row, `FEATURE_PARITY.md:1143` (the framework switchers of the React, Vue and Angular sites). They
live in repos this project never modifies (rule 9); the patches go to the user as text.

**README:** the "early release" status and the open parity checks are gone; Known limits names the slide-aside
difference (D51), guarded by `readme.test.ts`.
