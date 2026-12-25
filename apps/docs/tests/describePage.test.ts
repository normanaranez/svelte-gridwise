import { readFileSync } from 'node:fs';
import { describePage, describeSource } from '../scripts/describe-page.ts';
import { pages } from '../src/nav';

// React's scripts/seo-pages.ts describes each page by its opening prose (the search snippet); its seo.spec checks the
// Sorting page's. The Svelte pages are .svx files with a <script> block first.
describe('describePage', () => {
  it("describes Sorting by its opening sentence, as React's seo.spec expects", () => {
    expect(describePage('features/sorting', 'fallback')).toMatch(/^Click a header \(or press Enter on it\) to sort ascending/);
  });

  it("describes Getting Started by its own requirements, not the other frameworks' packages", () => {
    expect(describePage('getting-started', 'fallback')).toMatch(/^Svelte 5\.56 or newer is required/);
  });

  it('skips the script block, headings, examples and imports', () => {
    const source = '<script lang="ts">\n  import A from "a";\n\n  const x = 1;\n</script>\n\n# Title\n\n<Example name="X" />\n\nThe `fetchPage` prop, with **bold** and a [link](/x).';
    expect(describeSource(source, 'fallback')).toBe('The fetchPage prop, with bold and a link.');
  });

  it('falls back when a page has no prose, or no source (the overview)', () => {
    expect(describeSource('<script>\n</script>\n\n# Title\n', 'fallback')).toBe('fallback');
    expect(describePage('', 'fallback')).toBe('fallback');
  });

  it('gives every page a plain-text description of at most 160 characters', () => {
    for (const page of pages) {
      const text = page.description ?? describePage(page.slug, 'fallback');
      expect(text.length, page.slug).toBeLessThanOrEqual(160);
      // Inline code keeps its text (`<DataGrid>`, as React's does); markup, Svelte expressions and link syntax go.
      expect(text, page.slug).not.toMatch(/[{}]|<\/|\/>|\]\(/);
    }
  });

  it('reads the page source the build renders', () => {
    const source = readFileSync(new URL('../src/routes/features/sorting/+page.svx', import.meta.url), 'utf8');
    expect(describeSource(source, 'fallback')).toBe(describePage('features/sorting', 'fallback'));
  });
});
