/** Shiki in the browser, loaded on first use (CodeBlock). Pages' fenced code is highlighted at build time instead. */
import type { HighlighterGeneric, ShikiTransformer } from 'shiki';

export const LANGS = ['svelte', 'ts', 'js', 'bash', 'json', 'css', 'html'] as const;
export const THEMES = { light: 'github-light', dark: 'github-dark' } as const;

/**
 * Tokens below WCAG AA (4.5:1) on their theme's background, swapped for a darker or lighter shade of the same hue:
 * github-light's orange (props, fields) is 3.5:1 on white, as Vue's docs found (its DECISIONS); github-dark's comment
 * grey is 3.0:1 on #24292e. Used by the build-time highlighter (vite.config.ts) too.
 */
export const colorReplacements = {
  'github-light': { '#e36209': '#b54708' },
  'github-dark': { '#6a737d': '#959da5' },
};

/** CodeBlock's scrolling box takes the focus, so shiki's `<pre tabindex="0">` would be a second tab stop. */
export const untabbablePre: ShikiTransformer = {
  pre(node) {
    delete node.properties.tabindex;
  },
};

type Lang = (typeof LANGS)[number];
let highlighter: Promise<HighlighterGeneric<Lang, 'github-light' | 'github-dark'>> | undefined;

/** Highlighted `<pre class="shiki">` markup; an unknown language comes back as plain text. */
export async function highlight(code: string, lang: string): Promise<string> {
  highlighter ??= import('shiki').then(({ createHighlighter }) =>
    createHighlighter({ themes: Object.values(THEMES), langs: [...LANGS] }),
  );
  const h = await highlighter;
  const known = (LANGS as readonly string[]).includes(lang) ? (lang as Lang) : 'text';
  return h.codeToHtml(code, { lang: known, themes: THEMES, defaultColor: 'light', colorReplacements, transformers: [untabbablePre] });
}
