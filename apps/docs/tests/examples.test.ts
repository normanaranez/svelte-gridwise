// Every example file is shown on some page, and every <Example name> on a page names a file that exists, so neither a
// dead example nor an "Unknown example" box can ship. An example's own components (`files={['RatingEditor']}`) are shown
// in its Code tab. Shared .ts helpers (columns.ts, mockApi.ts, …) are exempt.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../src/', import.meta.url));

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

// Pages, and the overview's components (its feature tour shows examples; its code-to-grid section imports one).
const pages = [...walk(join(src, 'routes')), ...walk(join(src, 'components'))].filter((f) => f.endsWith('.svx') || f.endsWith('.svelte'));
/** `[page, example name]` for every `<Example name="…">` on a page. */
const uses = pages.flatMap((page) =>
  [...readFileSync(page, 'utf8').matchAll(/<Example\b[^>]*?\bname="([^"]+)"/g)].map((m) => [relative(src, page), m[1]!] as const),
);
/** `[page, file name]` for every component an `<Example files={[…]}>` shows next to its example. */
const parts = pages.flatMap((page) =>
  [...readFileSync(page, 'utf8').matchAll(/<Example\b[^>]*?\bfiles=\{\[([^\]]*)\]\}/g)].flatMap((m) =>
    [...m[1]!.matchAll(/'([^']+)'/g)].map((f) => [relative(src, page), f[1]!] as const),
  ),
);
/** `[file, example name]` for the feature tour's tabs (`example: 'KitchenSink'`), which pass the name to <Example>. */
const tabs = pages.flatMap((page) =>
  [...readFileSync(page, 'utf8').matchAll(/\bexample: '(\w+)'/g)].map((m) => [relative(src, page), m[1]!] as const),
);
/** `[file, example name]` for every example a component imports directly (`../../examples/QuickStart.svelte`). */
const imports = pages.flatMap((page) =>
  [...readFileSync(page, 'utf8').matchAll(/from '[./]*examples\/(\w+)\.svelte(?:\?raw)?'/g)].map((m) => [relative(src, page), m[1]!] as const),
);
const examples = readdirSync(join(src, 'examples'))
  .filter((f) => f.endsWith('.svelte'))
  .map((f) => f.slice(0, -'.svelte'.length));

describe('examples', () => {
  it('finds the examples and the pages that use them', () => {
    expect(examples).toContain('BasicGrid');
    expect(uses).toContainEqual(['routes/getting-started/+page.svx', 'BasicGrid']);
    expect(parts).toContainEqual(['routes/advanced/cell-editing/+page.svx', 'RatingEditor']);
    expect(tabs).toContainEqual(['components/overview/FeatureTour.svelte', 'KitchenSink']);
    expect(imports).toContainEqual(['components/landing/CodeToResult.svelte', 'QuickStart']);
  });

  it('shows every example on at least one page', () => {
    const used = new Set([...uses, ...parts, ...imports, ...tabs].map(([, name]) => name));
    expect(examples.filter((name) => !used.has(name))).toEqual([]);
  });

  it('names only examples that exist', () => {
    const missing = [...uses, ...parts, ...imports, ...tabs].filter(([, name]) => !existsSync(join(src, 'examples', `${name}.svelte`)));
    expect(missing).toEqual([]);
  });
});
