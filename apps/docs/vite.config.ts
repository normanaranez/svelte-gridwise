import { fileURLToPath } from 'node:url';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vite';

const lib = (file: string) => fileURLToPath(new URL(`../../packages/datagrid/src/${file}`, import.meta.url));

// SvelteKit 3 takes its configuration here; svelte.config.js is no longer read.
export default defineConfig({
  plugins: [
    tailwindcss(),
    // mdsvex 1 is a Vite plugin. Code highlighting is off until Phase 5 picks the site's highlighter (React uses shiki).
    mdsvex({ extensions: ['.svx'], templates: { default: '#lib/mdsvex/Page.svelte' }, highlight: false }),
    sveltekit({
      extensions: ['.svelte', '.svx'],
      preprocess: [vitePreprocess()],
      compilerOptions: { runes: true },
      // A noindex 404 page for GitHub Pages; every real route is prerendered to <slug>.html (D3).
      adapter: adapter({ fallback: '404.html' }),
      // Project Pages are served from /<repo> (no trailing slash); CI sets DOCS_BASE.
      paths: { base: (process.env.DOCS_BASE ?? '') as '' | `/${string}`, relative: false },
      prerender: { entries: ['*'], handleHttpError: 'fail', handleMissingId: 'fail' },
    }),
  ],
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
