// @vitest-environment node
// Svelte-only (FEATURE_PARITY §5.3 "Stylesheet"): the grid's `dark:` variant follows `data-dg-mode`, not the page's
// colour scheme. No grid class uses `dark:` yet, so `dist/styles.css` holds no trace of the variant (React's neither);
// this compiles the source stylesheet with Tailwind, as `pnpm build` does, and asks for a `dark:` utility.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compile } from 'tailwindcss';

const source = new URL('../../src/styles.css', import.meta.url);
const require = createRequire(import.meta.url);

async function build(candidates: string[]): Promise<string> {
  const compiler = await compile(readFileSync(source, 'utf8'), {
    base: dirname(fileURLToPath(source)),
    loadStylesheet: async (id) => {
      const path = require.resolve(id);
      return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
    },
  });
  return compiler.build(candidates);
}

describe('stylesheet', () => {
  it('declares the layer order and no preflight', () => {
    const css = readFileSync(source, 'utf8');
    expect(css).toMatch(/^@layer theme, base, components, utilities;$/m);
    // Only Tailwind's theme and utilities: `tailwindcss` itself or its preflight would restyle the host app.
    expect(css).not.toMatch(/@import\s+['"]tailwindcss(\/preflight(\.css)?)?['"]/);
    expect(css).toMatch(/@import 'tailwindcss\/theme\.css' layer\(theme\);/);
  });

  it('scopes the dark variant to [data-dg-mode="dark"] on the grid root and inside it', async () => {
    const css = await build(['dark:bg-dg-bg']);
    expect(css).toContain('.dark\\:bg-dg-bg:where([data-dg-mode="dark"], [data-dg-mode="dark"] *)');
    expect(css).not.toContain('prefers-color-scheme');
  });

  it('maps the grid colours onto the --dg-* variables', async () => {
    const css = await build(['bg-dg-header', 'text-dg-muted', 'border-dg-border']);
    expect(css).toMatch(/\.bg-dg-header\s*\{\s*background-color: var\(--dg-header-bg\)/);
    expect(css).toMatch(/\.text-dg-muted\s*\{\s*color: var\(--dg-text-muted\)/);
    expect(css).toMatch(/\.border-dg-border\s*\{\s*border-color: var\(--dg-border\)/);
  });
});
