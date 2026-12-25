/**
 * @gridwise/svelte — an AG Grid-style data grid for Svelte 5.
 *
 * Main entry: the `DataGrid` component, theming, locales, storage adapters and
 * every public type. Import `@gridwise/svelte/styles.css` once in your app.
 *
 * React's entry (FEATURE_PARITY.md §1.1), with `createDataGrid` for `useDataGrid` (D1) and the TanStack renderers.
 */
export { default as DataGrid } from './DataGrid.svelte';
// Re-exported so apps and the grid share one copy: FlexRender recognises these with `instanceof` (Q5).
export { FlexRender, renderSnippet, renderComponent } from '@tanstack/svelte-table';
export { createDataGrid } from './core/useDataGrid.svelte';
export type { DataGridInstance, GridActions, DataState, UseDataGridOptions } from './core/useDataGrid.svelte';
export type * from './publicTypes';

export { default as DataGridThemeProvider } from './theme/ThemeProvider.svelte';
export { themes, defaultTheme, materialTheme, antdTheme, bootstrapTheme, chakraTheme, shadcnTheme } from './theme/presets';
export type { ThemeName } from './theme/presets';
export { defaultDensity } from './theme/tokens';
export type { GridTokens, DensityTokens, ThemeOverrides } from './theme/tokens';

export { en } from './features/i18n/locales/en';
export { mergeLocale } from './features/i18n/LocaleProvider';

export {
  localStorageAdapter,
  sessionStorageAdapter,
  noopStorageAdapter,
  memoryStorageAdapter,
} from './features/persistence/storageAdapters';
export { CONFIG_VERSION, configsEqual } from './features/persistence/config';

export { defaultHotkeys } from './features/hotkeys/useGridHotkeys';
export { aggregations } from './features/grouping/aggregations';
export type {
  TextFilterValue,
  NumberFilterValue,
  DateFilterValue,
  SetFilterValue,
  ColumnFilterValue,
} from './features/filter/filterFns';
export { matchFilter } from './features/filter/filterFns';
export { TREE_COLUMN_ID } from './features/tree/treeData';

export type * from './types';
