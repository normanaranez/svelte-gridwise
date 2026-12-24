/** Shiki in the browser, loaded on first use (CodeBlock). Pages' fenced code is highlighted at build time instead. */
import type { HighlighterGeneric } from 'shiki';

export const LANGS = ['svelte', 'ts', 'js', 'bash', 'json', 'css', 'html'] as const;
export const THEMES = { light: 'github-light', dark: 'github-dark' } as const;

type Lang = (typeof LANGS)[number];
let highlighter: Promise<HighlighterGeneric<Lang, 'github-light' | 'github-dark'>> | undefined;

/** Highlighted `<pre class="shiki">` markup; an unknown language comes back as plain text. */
export async function highlight(code: string, lang: string): Promise<string> {
  highlighter ??= import('shiki').then(({ createHighlighter }) =>
    createHighlighter({ themes: Object.values(THEMES), langs: [...LANGS] }),
  );
  const h = await highlighter;
  const known = (LANGS as readonly string[]).includes(lang) ? (lang as Lang) : 'text';
  return h.codeToHtml(code, { lang: known, themes: THEMES, defaultColor: 'light' });
}
