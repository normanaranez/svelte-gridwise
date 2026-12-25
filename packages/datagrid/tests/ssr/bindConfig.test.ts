// Svelte-only (Q1): a grid with `bind:config` renders on the server with the bound layout, and the server never
// writes the binding (nothing changes the config while rendering).
import { render } from 'svelte/server';
import type { GridConfigInput } from '../../src';
import { makePeople } from '../fixtures';
import BindConfigHost from '../components/fixtures/BindConfigHost.svelte';

describe('bind:config on the server', () => {
  it('renders the bound layout: sort order, aria-sort and density', () => {
    const initial: GridConfigInput = {
      version: 1,
      columnOrder: ['firstName', 'lastName', 'age', 'city'],
      columnSizing: {},
      columnVisibility: {},
      columnPinning: { left: [], right: [] },
      sorting: [{ id: 'age', desc: true }],
      columnFilters: [],
      alignment: {},
      density: 'compact',
    };
    const html = render(BindConfigHost, { props: { initial } }).body;
    expect(html).toMatch(/aria-sort="descending"[^>]*>[\s\S]*?Age/);
    expect(html).toContain('data-dg-density="compact"');
    const ids = [...html.matchAll(/data-row-id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toEqual(makePeople(5).map((p) => p.id).reverse());
    expect(html).toContain('<output data-testid="bound-sorting">[{"id":"age","desc":true}]</output>');
  });

  it('renders an unset binding as the default layout', () => {
    const html = render(BindConfigHost).body;
    expect(html).not.toContain('aria-sort="descending"');
    expect(html).toContain('data-dg-density="standard"');
  });
});
