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

  it('ships compiled CSS only, not the Tailwind entry', () => {
    const css = readFileSync(new URL('dist/styles.css', root), 'utf8');
    expect(css).not.toMatch(/@import\s+['"]tailwindcss/);
    expect(existsSync(new URL('dist/src/styles.css', root))).toBe(false);
  });

  it('keeps the TData generic in the component declaration', () => {
    const dts = readFileSync(new URL('dist/types/DataGrid.d.svelte.ts', root), 'utf8');
    expect(dts).toMatch(/TData extends RowData/);
  });
});
