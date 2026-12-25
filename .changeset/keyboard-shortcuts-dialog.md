---
'@gridwise/svelte': minor
---

New: a keyboard shortcuts dialog. Press `?` (`Shift+/`) inside a grid, click the toolbar's new keyboard shortcuts button (`toolbarControls={{ shortcuts: true }}`), or call the new `grid.openShortcuts()` from your own controls to see every shortcut the grid answers, with any bindings you changed. The dialog keeps focus inside until you close it with Escape or its close button, then gives focus back. `toolbarControls.shortcuts`, `hotkeys.bindings.help` and `openShortcuts()` no longer warn that they are coming soon.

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
