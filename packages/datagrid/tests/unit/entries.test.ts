import * as tanstack from '@tanstack/svelte-table';
import * as root from '../../src/index';
import * as headless from '../../src/headless';
import * as svelteQuery from '../../src/svelteQuery.svelte';

describe('package entries', () => {
  it('re-exports the renderers from the same @tanstack/svelte-table copy (Q5)', () => {
    // FlexRender recognises renderSnippet/renderComponent results with instanceof, so these must be TanStack's own.
    expect(root.FlexRender).toBe(tanstack.FlexRender);
    expect(root.renderSnippet).toBe(tanstack.renderSnippet);
    expect(root.renderComponent).toBe(tanstack.renderComponent);
  });

  it('exports the DataGrid component from the root entry', () => {
    expect(typeof root.DataGrid).toBe('function');
  });

  it("exports React's pure runtime API from the main entry (the theme provider follows in Phase 4)", () => {
    // React's publicSurface list (tests/unit/publicSurface.test.ts) minus what Phase 4 adds.
    const names = [
      'CONFIG_VERSION', 'TREE_COLUMN_ID', 'aggregations', 'antdTheme', 'bootstrapTheme', 'chakraTheme', 'configsEqual',
      'defaultDensity', 'defaultHotkeys', 'defaultTheme', 'en', 'localStorageAdapter', 'materialTheme', 'matchFilter',
      'memoryStorageAdapter', 'mergeLocale', 'noopStorageAdapter', 'sessionStorageAdapter', 'shadcnTheme', 'themes',
      'createDataGrid',
    ];
    for (const name of names) expect(root, name).toHaveProperty(name);
    expect(root.TREE_COLUMN_ID).toBe('dg-tree');
  });

  it('loads the headless and svelte-query entries', () => {
    expect(headless).toBeTypeOf('object');
    expect(svelteQuery).toBeTypeOf('object');
  });
});
