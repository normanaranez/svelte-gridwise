// D19: size-limit's bundlers can't compile .svelte files, so the measured bundles are built here by Vite with the
// Svelte plugin (minified ESM, `svelte` external as React keeps `react` out), and size-limit's `file` preset
// measures the output (.size-limit.json). One build per entry (SIZE_ENTRY): a multi-entry build would split shared
// code into chunks that the file preset doesn't count. size/build.mjs runs them.
import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

const name = process.env.SIZE_ENTRY ?? 'index';

export default defineConfig({
  plugins: [svelte()],
  define: { 'process.env.NODE_ENV': '"production"' },
  resolve: { conditions: ['browser'] },
  build: {
    outDir: fileURLToPath(new URL('./dist', import.meta.url)),
    emptyOutDir: false,
    minify: true,
    lib: { entry: fileURLToPath(new URL(`./entries/${name}.ts`, import.meta.url)), formats: ['es'], fileName: () => `${name}.js` },
    rolldownOptions: {
      external: [/^svelte($|\/)/, /^@tanstack\/svelte-query/],
      // The entry file is the eager bundle; a lazily imported module (the Excel writer) becomes its own `lazy-*` chunk,
      // reported separately (.size-limit.json), as React's budget leaves its lazy import out.
      output: { chunkFileNames: `lazy-${name}-[name].js` },
    },
  },
});
