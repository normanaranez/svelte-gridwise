/**
 * The theme context (React's `ThemeProvider.tsx`). A grid's own `theme` prop wins. The `DataGridThemeProvider`
 * component that sets it arrives with theming (Phase 4, group 15); the value is a getter object (D6).
 */
import { getContext, setContext } from 'svelte';
import type { ColorMode, Density } from '../types';
import type { ThemeInput } from './tokens';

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
