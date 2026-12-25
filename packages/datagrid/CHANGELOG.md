# @gridwise/svelte

## 0.2.0

### Minor Changes

- [#23](https://github.com/normanaranez/svelte-gridwise/pull/23) [`1f532c1`](https://github.com/normanaranez/svelte-gridwise/commit/1f532c1ab710cae2bf88c453543c6b3ca28c6262) Thanks [@normanaranez](https://github.com/normanaranez)! - New: a keyboard shortcuts dialog. Press `?` (`Shift+/`) inside a grid, click the toolbar's new keyboard shortcuts button (`toolbarControls={{ shortcuts: true }}`), or call the new `grid.openShortcuts()` from your own controls to see every shortcut the grid answers, with any bindings you changed. The dialog keeps focus inside until you close it with Escape or its close button, then gives focus back. `toolbarControls.shortcuts`, `hotkeys.bindings.help` and `openShortcuts()` no longer warn that they are coming soon.
  
  The other default shortcuts already worked in 0.1.0; they are now tested and documented one by one. Each can be turned off with `hotkeys={{ bindings: { action: null } }}`, and every one but paste can be moved to another key the same way (`hotkeys={{ enabled: false }}` turns them all off, paste included). `Mod` is ⌘ on macOS and Ctrl elsewhere:
  
  - Copy `Mod+C`, paste `Mod+V` (editable columns; pasting follows the browser's own shortcut, so `paste` can only be turned off), clear cells `Delete`, fill down `Mod+D` (with `fillHandle`)
  - Select all `Mod+A`, toggle row selection `Space`
  - Search `Mod+F`, open the column filter `Alt+ArrowDown`
  - Align left, center, right `Mod+Shift+L`, `Mod+Shift+C`, `Mod+Shift+R`; cycle pinning `Mod+Shift+P`
  - Toggle the sidebar `Mod+B`, export `Mod+E`
  - Undo `Mod+Z`, redo `Mod+Shift+Z`
  - Open or close a detail panel or a group or tree row `Alt+Enter`
  - Shortcuts help `Shift+/` (`?`), new with the dialog
  
  Navigation keys are fixed: the arrow keys (`Shift` extends a cell range), `Home`, `End`, `PageUp`, `PageDown`, `Mod+Home` and `Mod+End`. The docs' Hotkeys page lists them all, with an example that rebinds the sidebar to `Mod+Shift+S` and turns export off.

### Patch Changes

- [#22](https://github.com/normanaranez/svelte-gridwise/pull/22) [`7ec35b8`](https://github.com/normanaranez/svelte-gridwise/commit/7ec35b8eeff54a7e5e68750eca3c6412c8f5fa75) Thanks [@normanaranez](https://github.com/normanaranez)! - Screen readers and accessibility checkers no longer flag an empty, loading or failed grid: the "No rows", loading and error messages now sit in a row and cell of the grid, and the loading skeleton is hidden from assistive technology (the grid itself is marked busy). The sidebar's column list items are now in proper lists.

## 0.1.0

### Minor Changes

- [#20](https://github.com/normanaranez/svelte-gridwise/pull/20) [`7460c0d`](https://github.com/normanaranez/svelte-gridwise/commit/7460c0d97e9cd836c661b881a4368f696797f74c) Thanks [@normanaranez](https://github.com/normanaranez)! - **First release.** `@gridwise/svelte` brings GridWise, the data grid of `@gridwise/react`, to Svelte 5. This early release ships the features listed as "Available now" in the [README](https://github.com/normanaranez/svelte-gridwise#readme); the rest are typed but still coming, and warn once in development when you use them (`[svelte-gridwise] "x" is coming soon and has no effect yet.`). Until 1.0.0, a minor release may change the API.
