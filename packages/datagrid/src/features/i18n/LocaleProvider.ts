/**
 * The grid's locale. React's `LocaleProvider.tsx` is a context provider; here `mergeLocale` comes first, and the
 * Svelte context (`setContext`/`getContext` with a getter, D6) is added with the components in Phase 4.
 */
import { en, type GridLocale } from './locales/en';

/** Merges partial overrides over English so new strings never render blank. */
export function mergeLocale(overrides?: Partial<GridLocale>, base: GridLocale = en): GridLocale {
  if (!overrides) return base;
  return {
    ...base,
    ...overrides,
    shortcutLabels: { ...base.shortcutLabels, ...overrides.shortcutLabels },
  };
}
