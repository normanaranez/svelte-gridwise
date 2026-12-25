// Every example file is shown on some page, and every <Example name> on a page names a file that exists, so neither a
// dead example nor an "Unknown example" box can ship. An example's own components (`files={['RatingEditor']}`) are shown
// in its Code tab. Shared .ts helpers (columns.ts, mockApi.ts, …) are exempt.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exampleRefs } from './exampleRefs';

const src = fileURLToPath(new URL('../src/', import.meta.url));

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

// Pages, and the overview's components (its feature tour shows examples; its code-to-grid section imports one).
const pages = [...walk(join(src, 'routes')), ...walk(join(src, 'components'))].filter((f) => f.endsWith('.svx') || f.endsWith('.svelte'));
/** `[page, example name]` for each way a page renders an example (exampleRefs.ts). */
const refs = pages.map((page) => [relative(src, page), exampleRefs(readFileSync(page, 'utf8'))] as const);
const uses = refs.flatMap(([page, r]) => r.uses.map((name) => [page, name] as const));
const parts = refs.flatMap(([page, r]) => r.parts.map((name) => [page, name] as const));
const tabs = refs.flatMap(([page, r]) => r.tabs.map((name) => [page, name] as const));
const imports = refs.flatMap(([page, r]) => r.imports.map((name) => [page, name] as const));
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

  it("leaves the site's theme, colour mode and direction to the frame's DataGridThemeProvider, as React's examples do", () => {
    // React's LiveExample wraps every example in ExampleFrame (DataGridThemeProvider + a dir wrapper); its examples
    // never read the docs settings. Theming.svelte passes its own picker's mode, as React's does.
    const frame = readFileSync(join(src, 'lib', 'ExampleFrame.svelte'), 'utf8');
    expect(frame).toContain('<DataGridThemeProvider');
    expect(readFileSync(join(src, 'lib', 'Example.svelte'), 'utf8')).toContain('<ExampleFrame');
    const reading = examples.filter((name) => /exampleColorMode|theme\.svelte|exampleSettings/.test(readFileSync(join(src, 'examples', `${name}.svelte`), 'utf8')));
    expect(reading).toEqual([]);
    expect(existsSync(join(src, 'lib', 'exampleColorMode.ts'))).toBe(false);
  });
});
