/**
 * The theme context (React's `ThemeProvider.tsx`). `ThemeProvider.svelte` (exported as `DataGridThemeProvider`) sets
 * it with a getter object (D6); `DataGrid.svelte` reads it, and its own `theme`/`colorMode` props win.
 */
import { getContext, setContext } from 'svelte';
import type { ColorMode, Density } from '../types';
import type { ThemeInput } from '@gridwise/core';

export interface ThemeContextValue {
  theme?: ThemeInput;
  colorMode?: ColorMode;
  density?: Density;
}

const KEY = Symbol('dgTheme');
const EMPTY: ThemeContextValue = {};

export function setThemeContext(value: ThemeContextValue): void {
  setContext(KEY, value);
}

export function useThemeContext(): ThemeContextValue {
  return getContext<ThemeContextValue | undefined>(KEY) ?? EMPTY;
}
