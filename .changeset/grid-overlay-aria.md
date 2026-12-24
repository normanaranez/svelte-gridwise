---
'@gridwise/svelte': patch
---

Screen readers and accessibility checkers no longer flag an empty, loading or failed grid: the "No rows", loading and error messages now sit in a row and cell of the grid, and the loading skeleton is hidden from assistive technology (the grid itself is marked busy). The sidebar's column list items are now in proper lists.
