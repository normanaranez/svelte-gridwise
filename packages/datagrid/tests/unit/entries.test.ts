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

  it('loads the headless and svelte-query entries', () => {
    expect(headless).toBeTypeOf('object');
    expect(svelteQuery).toBeTypeOf('object');
  });
});
