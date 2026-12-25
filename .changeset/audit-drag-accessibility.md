---
'@gridwise/svelte': patch
---

Drag and drop is now accessible the way it is in `@gridwise/react`. Column headers, the sidebar's column tree and the group chips:

- keep their screen-reader instructions and live region inside the grid, not in `document.body`;
- announce moves at once, without a half-second delay;
- carry React's ARIA attributes. The sidebar's grip is a "sortable" button, pressed only while it is dragged, and no handle has `aria-grabbed` any more.

Pressing Enter on a column you picked up with the keyboard now drops it and sorts it, as in React. The configuration's `hydrated` flag stays true when `storage` is added after mount, as in React. The deprecated `toolbarControls.sidebarToggle` warning now uses React's text.
