/**
 * The site's light/dark choice (React's DocsSettings colour half; the grid preset and direction are in
 * exampleSettings.svelte.ts). The inline script in app.html applies the stored choice before first paint; this module
 * takes over once the layout mounts, so the server render and hydration both see the default (`system`) and nothing
 * renders differently while hydrating (CLAUDE.md, gate storage on mount).
 */
export type ColorPreference = 'system' | 'light' | 'dark';
export type ColorMode = 'light' | 'dark';

/** Same key as the script in app.html and as React's site. */
const KEY = 'docs:mode';
const PREFERENCES: readonly ColorPreference[] = ['system', 'light', 'dark'];

class Theme {
  /** What the reader chose; `system` follows the OS. */
  preference = $state<ColorPreference>('system');
  #systemDark = $state(false);
  /**
   * Whether `mode` is the reader's real choice yet. Until the layout mounts it is the server's default (light), so
   * the example frame hides prerendered grids on a dark page until then (app.css) rather than flash them light.
   */
  started = $state(false);
  /** The mode in effect right now; ExampleFrame gives it to the examples through DataGridThemeProvider. */
  readonly mode: ColorMode = $derived(this.preference === 'system' ? (this.#systemDark ? 'dark' : 'light') : this.preference);

  /** Reads the stored choice and follows the OS setting. Call once, from the root layout's effect; returns the cleanup. */
  start(): () => void {
    try {
      const stored = localStorage.getItem(KEY) as ColorPreference | null;
      if (stored && PREFERENCES.includes(stored)) this.preference = stored;
    } catch {
      // storage unavailable (private mode): keep the default
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      this.#systemDark = mq.matches;
      this.#apply();
    };
    onChange();
    mq.addEventListener('change', onChange);
    this.started = true;
    return () => mq.removeEventListener('change', onChange);
  }

  set(preference: ColorPreference): void {
    this.preference = preference;
    try {
      localStorage.setItem(KEY, preference);
    } catch {
      // storage unavailable: the choice lasts for this page only
    }
    this.#apply();
  }

  // Imperative rather than an effect: the attribute must change in the same task as the click or the OS switch.
  #apply() {
    document.documentElement.dataset.theme = this.mode;
  }
}

export const theme = new Theme();
