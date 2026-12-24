// Every example file is shown on some page, and every <Example name> on a page names a file that exists, so neither a
// dead example nor an "Unknown example" box can ship. Shared .ts helpers (columns.ts, mockApi.ts, …) are exempt.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../src/', import.meta.url));

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

const pages = walk(join(src, 'routes')).filter((f) => f.endsWith('.svx') || f.endsWith('.svelte'));
/** `[page, example name]` for every `<Example name="…">` on a page. */
const uses = pages.flatMap((page) =>
  [...readFileSync(page, 'utf8').matchAll(/<Example\b[^>]*?\bname="([^"]+)"/g)].map((m) => [relative(src, page), m[1]!] as const),
);
const examples = readdirSync(join(src, 'examples'))
  .filter((f) => f.endsWith('.svelte'))
  .map((f) => f.slice(0, -'.svelte'.length));

describe('examples', () => {
  it('finds the examples and the pages that use them', () => {
    expect(examples).toContain('BasicGrid');
    expect(uses).toContainEqual(['routes/getting-started/+page.svx', 'BasicGrid']);
  });

  it('shows every example on at least one page', () => {
    const used = new Set(uses.map(([, name]) => name));
    expect(examples.filter((name) => !used.has(name))).toEqual([]);
  });

  it('names only examples that exist', () => {
    const missing = uses.filter(([, name]) => !existsSync(join(src, 'examples', `${name}.svelte`)));
    expect(missing).toEqual([]);
  });
});
