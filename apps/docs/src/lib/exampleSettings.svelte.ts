/**
 * The grid theme preset and text direction every example on the site uses (React's DocsSettings `themeName` and `dir`;
 * the light/dark half is theme.svelte.ts). ExampleFrame applies them through DataGridThemeProvider and a `dir` wrapper,
 * and ExampleSettings picks them. As in React, the preset is remembered (`docs:theme`) and the direction is not.
 *
 * The stored preset is read once the layout mounts, so the server render and hydration both see `gridwise` (CLAUDE.md,
 * gate storage on mount); app.html's script marks a page whose stored preset differs (`data-grid-theme`), and app.css
 * hides its examples until then, as it does on a dark page.
 */
import { DOCS_THEME_NAMES, type DocsThemeName } from './gridTheme.ts';

/** Same key as React's site and app.html's script. */
const KEY = 'docs:theme';

class ExampleSettings {
  themeName = $state<DocsThemeName>('gridwise');
  dir = $state<'ltr' | 'rtl'>('ltr');
  /** Whether `themeName` is the reader's stored choice yet (see above). */
  started = $state(false);

  /** Reads the stored preset. Call once, from the root layout's effect. */
  start(): void {
    try {
      const stored = localStorage.getItem(KEY) as DocsThemeName | null;
      if (stored && DOCS_THEME_NAMES.includes(stored)) this.themeName = stored;
    } catch {
      // storage unavailable (private mode): keep the default
    }
    this.started = true;
  }

  setThemeName(name: DocsThemeName): void {
    this.themeName = name;
    try {
      localStorage.setItem(KEY, name);
    } catch {
      // storage unavailable: the choice lasts for this page only
    }
  }

  setDir(dir: 'ltr' | 'rtl'): void {
    this.dir = dir;
  }
}

export const exampleSettings = new ExampleSettings();
