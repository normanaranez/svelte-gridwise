// @vitest-environment node
// Checks dist/: run `pnpm build` first (CI builds before testing).
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
const targets = Object.values(pkg.exports as Record<string, string | Record<string, string>>).flatMap((t) =>
  typeof t === 'string' ? [t] : Object.values(t),
);

describe('build output', () => {
  it.each(targets)('has %s', (target) => {
    expect(existsSync(new URL(target, root))).toBe(true);
  });

  it('ships the component as .svelte source with its declaration', () => {
    expect(existsSync(new URL('dist/src/DataGrid.svelte', root))).toBe(true);
    expect(existsSync(new URL('dist/types/DataGrid.d.svelte.ts', root))).toBe(true);
  });

  it('ships the theme provider as .svelte source with its declaration, exported from the main entry', () => {
    expect(existsSync(new URL('dist/src/theme/ThemeProvider.svelte', root))).toBe(true);
    expect(readFileSync(new URL('dist/types/theme/ThemeProvider.d.svelte.ts', root), 'utf8')).toMatch(/children: Snippet/);
    expect(readFileSync(new URL('dist/src/index.js', root), 'utf8')).toContain(
      "export { default as DataGridThemeProvider } from './theme/ThemeProvider.svelte';",
    );
  });

  it('ships compiled CSS only, not the Tailwind entry', () => {
    const css = readFileSync(new URL('dist/styles.css', root), 'utf8');
    expect(css).not.toMatch(/@import\s+['"]tailwindcss/);
    expect(existsSync(new URL('dist/src/styles.css', root))).toBe(false);
  });

  it("ships React's grid stylesheet, not only Tailwind's layers", () => {
    // Colour tokens are `@theme inline`, so they appear only where a utility uses them; these rules always ship.
    const css = readFileSync(new URL('dist/styles.css', root), 'utf8');
    expect(css).toMatch(/\.dg-root\[data-dg-mode=["']?dark["']?\]/);
    for (const cls of ['.dg-cell', '.dg-row', '.dg-editor', '.dg-skeleton', '.dg-sr', '.dg-pinned-start']) expect(css).toContain(cls);
  });

  it('keeps the TData generic in the component declaration', () => {
    const dts = readFileSync(new URL('dist/types/DataGrid.d.svelte.ts', root), 'utf8');
    expect(dts).toMatch(/TData extends RowData/);
  });

  it('names no renamed generic in the ref exports', () => {
    // svelte2tsx renames TData to TData_1 inside export annotations, an unbound name in apps (`test:pack` caught it).
    const dts = readFileSync(new URL('dist/types/DataGrid.d.svelte.ts', root), 'utf8');
    expect(dts).not.toMatch(/\bTData_\d/);
  });

  it('declares config as the one bindable prop, so apps type-check bind:config (Q1)', () => {
    const dts = readFileSync(new URL('dist/types/DataGrid.d.svelte.ts', root), 'utf8');
    expect(dts).toContain('bindings: "config"');
  });
});
