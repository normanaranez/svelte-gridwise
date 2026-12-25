# Step C, group 16: hotkeys and accessibility

> For agentic workers: one fresh subagent per task, in order; ledger at
> `.superpowers/sdd/2026-12-24-step-c-group-16-hotkeys/progress.md`.

**Goal:** finish React's keyboard shortcuts and accessibility features in `@gridwise/svelte`, so the shortcuts dialog,
`openShortcuts`, the toolbar's shortcuts button and every default hotkey work as in React `aed373c`, and the
`hotkeys` docs page becomes a full page.

**Branch:** `feat/phase-4-hotkeys` (from master `7ec35b8`).

**Done when (Step C rule, CLAUDE.md rule 14):** tests pass; the `hotkeys` Coming soon page is a full page with
working examples; its status is `ready`; `toolbarControls.shortcuts`, `hotkeys.bindings.help` and `openShortcuts`
leave `COMING_SOON`; the README lists are updated; a `minor` changeset is added; then a release is offered and waits.
The PR touches `packages/datagrid` and `apps/docs`, so merging deploys the docs: open it, don't merge without a yes
(rule 4).

## Global constraints

- React `aed373c` decides behaviour (`packages/datagrid/src/components/Overlay/ShortcutsDialog.tsx`,
  `features/hotkeys/useGridHotkeys.ts`, `DataGrid.tsx`, its tests and `e2e/`); Vue `f1723be` shows how. Both read-only.
- No public API change: every name used here is already typed in `types.ts` and the locale.
- Tests first; React twins keep file and test names; flaky means broken (new async tests 3×).
- `FEATURE_PARITY.md` rows ticked only when a test covers them; differences go in `DECISIONS.md`.

## Task 1: shortcuts dialog, `help`, `openShortcuts`, toolbar button

Port `ShortcutsDialog.tsx` → `components/Overlay/ShortcutsDialog.svelte` (portalled into the grid's portal element,
platform-formatted keys, locale `shortcutsTitle`/`close`/`shortcutLabels`, focus in and back to the opener, Escape
closes). Wire the `help` hotkey (`Shift+/`; check `@tanstack/svelte-hotkeys` 1.1 types for the cast), the real
`openShortcuts` ref function (replacing the warn-only stub), and the toolbar's shortcuts button with its title hints.
Remove the three entries from `COMING_SOON` (the list may become empty: keep the module, its types and its tests
working with an empty list). Twins to finish: `ToolbarControls` 5/5, `ExternalControls` 8/8, `SidebarTabs` 18/18,
`CellEditing` 25/25, `ApiRenames` 11/11, plus any React test naming the dialog.

## Task 2: every default hotkey, navigation keys, isolation, ARIA

Per-action twins for each `defaultHotkeys` action (copy, selectAll, focusSearch, openFilter, alignLeft/Center/Right,
cyclePin, toggleSidebar, undo/redo, export, help, toggleExpand), `bindings` overrides and `null`, `enabled: false`;
Home/End/PageUp/PageDown/Mod+Home/Mod+End; hotkey isolation (two grids; a grid in a detail panel) by target, never
`stopPropagation`; the ARIA attributes in FEATURE_PARITY's "Keyboard and accessibility" row; Announcer only when
something announces. Port `e2e/a11y.spec.ts` and the `e2e/helpers.ts` it needs; add the keyboard parts only jsdom
can't check (real focus, PageUp/PageDown with the virtualizer).

## Task 3: docs, statuses, records

Port React's `hotkeys.mdx` and `Hotkeys.tsx` example; `featureStatus` → `hotkeys: 'ready'`; drop the `<Soon>`
callouts for the shortcuts dialog (toolbar, external controls, api/props, api/ref, overview badges) and the
`Hotkeys` "soon" handling; `toolbar.ts` stays React's copy; README "Available now"/"Coming soon" lists; FEATURE_PARITY
rows (§4 hotkeys, locale, tests, §11 hotkeys page, §12 Hotkeys example); DECISIONS if anything differs; `minor`
changeset written for users.

## Task 4: finish

Full check + all e2e in Docker + `pnpm install --frozen-lockfile`; fresh reviewer; fix Critical/Important with
tests; push, open the PR, watch CI; stop for the user (merge deploys the docs; release offer).
