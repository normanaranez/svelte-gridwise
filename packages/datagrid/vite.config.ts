import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

const src = (file: string) => fileURLToPath(new URL(`./src/${file}`, import.meta.url));

const alias = [
  { find: /^@gridwise\/svelte\/headless$/, replacement: src('headless.ts') },
  { find: /^@gridwise\/svelte\/svelte-query$/, replacement: src('svelteQuery.svelte.ts') },
  { find: /^@gridwise\/svelte$/, replacement: src('index.ts') },
];

export default defineConfig({
  plugins: [svelte()],
  resolve: { alias },
  test: {
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    projects: [
      {
        extends: true,
        // Testing Library renders on the client: resolve svelte's browser build, not the server one.
        resolve: { conditions: ['browser'] },
        test: { name: 'client', environment: 'jsdom', include: ['tests/**/*.test.ts'], exclude: ['tests/ssr/**'] },
      },
      {
        extends: true,
        // Server rendering: node, svelte's server build, components compiled for SSR.
        test: { name: 'ssr', environment: 'node', include: ['tests/ssr/**/*.test.ts'] },
      },
    ],
  },
});
