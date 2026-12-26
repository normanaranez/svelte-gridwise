// The site keeps React's navigation exactly: the same 47 pages, slugs, titles, sections and order (React
// apps/docs/src/nav.ts at aed373c). The list is written out so a change on either side is a visible diff.
import { nav, pageBySlug, pages, pageTitle } from '../src/nav';

const REACT_PAGES: [slug: string, title: string][] = [
  ['', 'Overview'],
  ['getting-started', 'Getting Started'],
  ['playground', 'Playground'],
  ['features/sorting', 'Sorting'],
  ['features/filtering', 'Filtering'],
  ['features/row-selection', 'Row Selection'],
  ['features/virtualization', 'Virtualization'],
  ['features/infinite-scroll', 'Infinite Scroll'],
  ['features/pagination', 'Pagination'],
  ['features/tree-data', 'Tree Data'],
  ['features/grouped-columns', 'Grouped Columns'],
  ['features/cell-range', 'Cell Range & Clipboard'],
  ['features/export', 'Export'],
  ['features/header-menu', 'Header Menu'],
  ['features/drag-and-drop', 'Drag & Drop'],
  ['features/resizing', 'Resizing'],
  ['features/pinning', 'Pinning'],
  ['features/pinned-rows', 'Pinned Rows'],
  ['features/row-drag', 'Row Drag'],
  ['features/alignment', 'Alignment'],
  ['features/column-renaming', 'Column Renaming'],
  ['features/column-colors', 'Column Colors'],
  ['features/sidebar', 'Columns Sidebar'],
  ['features/toolbar', 'Toolbar'],
  ['features/external-controls', 'External Controls'],
  ['features/persistence', 'Config Persistence'],
  ['features/saved-views', 'Saved Views'],
  ['features/error-handling', 'Error Handling'],
  ['advanced/cell-editing', 'Cell Editing'],
  ['advanced/fill-handle', 'Fill Handle'],
  ['advanced/row-grouping', 'Row Grouping & Aggregation'],
  ['advanced/master-detail', 'Master-Detail'],
  ['theming', 'Theming'],
  ['features/i18n-rtl', 'i18n & RTL'],
  ['hotkeys', 'Hotkeys'],
  ['headless', 'Headless'],
  ['api/props', 'Props'],
  ['api/column-def', 'ColumnDef & meta'],
  ['api/events', 'Events'],
  ['api/ref', 'Ref methods'],
  ['api/config', 'GridConfig schema'],
  ['api/storage', 'Storage adapter'],
  ['recipes', 'Recipes'],
  ['performance', 'Performance'],
  ['contributing', 'Contributing & Support'],
  ['changelog', 'Changelog'],
  ['versioning', 'Versioning & Upgrading'],
];

describe('nav', () => {
  it("has React's 47 pages in React's order, with React's titles", () => {
    expect(REACT_PAGES).toHaveLength(47);
    expect(pages.map((p) => [p.slug, p.title])).toEqual(REACT_PAGES);
  });

  it("groups them in React's sections", () => {
    expect(nav.map((s) => s.title)).toEqual(['Getting Started', 'Features', 'Customization', 'API Reference', 'Examples', 'Guides']);
  });

  it('marks the advanced pages and the full-width ones as React does', () => {
    expect(pages.filter((p) => p.advanced).map((p) => p.slug)).toEqual([
      'advanced/cell-editing',
      'advanced/fill-handle',
      'advanced/row-grouping',
      'advanced/master-detail',
    ]);
    expect(pages.filter((p) => p.layout === 'full').map((p) => p.slug)).toEqual(['']);
  });

  it('titles pages "<Title> — GridWise Svelte Data Grid", as React does, and the overview with the site title', () => {
    expect(pageTitle(pageBySlug('features/sorting'))).toBe('Sorting — GridWise Svelte Data Grid');
    expect(pageTitle(pageBySlug(''))).toBe('GridWise — the fast, flexible Svelte data grid');
    expect(pageTitle(undefined)).toBe('Page not found — GridWise Svelte Data Grid');
  });
});
