import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Adapter } from '@sveltejs/kit';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { mdsvex } from 'mdsvex';
import { createHighlighter } from 'shiki';
import { describePage } from './scripts/describe-page.ts';
import { colorReplacements, untabbablePre } from './src/lib/highlight.ts';
import { pages, siteDescription } from './src/nav.ts';
import { defineConfig } from 'vite';

// Fenced code in .svx pages is highlighted here, at build time, with React's two shiki themes at once: light inline,
// dark in --shiki-dark (app.css switches on data-theme). mdsvex 1 wants a synchronous highlighter, so it loads first.
const LANGS = ['svelte', 'ts', 'js', 'bash', 'sh', 'json', 'css', 'html'];
const shiki = await createHighlighter({ themes: ['github-light', 'github-dark'], langs: LANGS });
const highlight = (code: string, { lang, inline }: { lang: string; inline: boolean }) =>
  inline
    ? null
    : shiki.codeToHtml(code, {
        lang: LANGS.includes(lang) ? lang : 'text',
        themes: { light: 'github-light', dark: 'github-dark' },
        defaultColor: 'light',
        colorReplacements,
        // CodeBlock's scrolling box is the tab stop; shiki's <pre tabindex="0"> warned once per block at build.
        transformers: [untabbablePre],
      });

// Each page's search-result description (React's seo-pages `describePage`): its nav description, else its opening
// prose; the overview's is the site's. The layout's head reads it.
const descriptions = Object.fromEntries(pages.map((p) => [p.slug, p.description ?? describePage(p.slug, siteDescription)]));

const OUT = process.env.DOCS_OUT ?? 'build';

/**
 * adapter-static writes the fallback (GitHub Pages' 404.html for unknown URLs) as the bare app shell, with no head of
 * its own. React's 404.html is noindex so unknown URLs stay out of search results (its seo.spec); this adds that tag.
 */
function noindexFallback(inner: Adapter): Adapter {
  return {
    ...inner,
    async adapt(builder) {
      await inner.adapt(builder);
      const file = `${OUT}/404.html`;
      const html = readFileSync(file, 'utf8');
      if (!html.includes('<meta charset="utf-8" />')) throw new Error('noindexFallback: 404.html has no <meta charset>');
      writeFileSync(file, html.replace('<meta charset="utf-8" />', () => '<meta charset="utf-8" />\n    <meta name="robots" content="noindex" />'));
    },
  };
}

const lib = (file: string) => fileURLToPath(new URL(`../../packages/datagrid/src/${file}`, import.meta.url));

// SvelteKit 3 takes its configuration here; svelte.config.js is no longer read.
export default defineConfig({
  plugins: [
    tailwindcss(),
    // mdsvex 1 is a Vite plugin. heading_ids feeds the table of contents; links.base puts the base path in front of
    // root links written in markdown; components swaps each fence's <pre> for CodeBlock (copy button).
    // packages/datagrid/CHANGELOG.md is markdown too: the changelog page imports it, so it is rendered at build time from
    // the file Changesets writes, with a template that drops the file's own title.
    mdsvex({
      extensions: ['.svx', '.md'],
      templates: { default: '#lib/mdsvex/Page.svelte', changelog: '#lib/mdsvex/Changelog.svelte' },
      select_template: (id) => (id.endsWith('/CHANGELOG.md') ? 'changelog' : undefined),
      components: '#lib/mdsvex/components.ts',
      heading_ids: true,
      links: { base: { import: 'resolve', from: '$app/paths' } },
      highlight,
    }),
    sveltekit({
      extensions: ['.svelte', '.svx', '.md'],
      preprocess: [vitePreprocess()],
      compilerOptions: { runes: true },
      // A noindex 404 page for GitHub Pages; every real route is prerendered to <slug>.html (D3).
      // DOCS_OUT lets e2e keep a public build (build-public) next to the one with the spike pages.
      adapter: noindexFallback(adapter({ pages: OUT, assets: OUT, fallback: '404.html' })),
      // Project Pages are served from /<repo> (no trailing slash); CI sets DOCS_BASE.
      paths: { base: (process.env.DOCS_BASE ?? '') as '' | `/${string}`, relative: false },
      prerender: { entries: ['*'], handleHttpError: 'fail', handleMissingId: 'fail' },
    }),
  ],
  define: { __BUILD_YEAR__: JSON.stringify(new Date().getFullYear()), __PAGE_DESCRIPTIONS__: JSON.stringify(descriptions) },
  // The docs consume the library's source directly so edits hot-reload (as React's and Vue's do).
  resolve: {
    alias: [
      { find: /^@gridwise\/svelte\/headless$/, replacement: lib('headless.ts') },
      { find: /^@gridwise\/svelte\/svelte-query$/, replacement: lib('svelteQuery.svelte.ts') },
      { find: /^@gridwise\/svelte\/styles\.css$/, replacement: lib('styles.css') },
      { find: /^@gridwise\/svelte$/, replacement: lib('index.ts') },
    ],
  },
});
