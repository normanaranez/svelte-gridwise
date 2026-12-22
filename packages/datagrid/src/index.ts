/**
 * @gridwise/svelte: AG Grid-style data grid for Svelte 5.
 * Phase 1 skeleton: the full public surface arrives with Phase 2 (types) and Phase 4 (UI).
 */
export { default as DataGrid } from './DataGrid.svelte';
// Re-exported so apps and the grid share one copy: FlexRender recognises these with `instanceof` (Q5).
export { FlexRender, renderSnippet, renderComponent } from '@tanstack/svelte-table';
