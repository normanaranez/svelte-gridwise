// Twin of React's ProviderDensity.test.tsx. The fixture hands the grid out through `onGrid`; `act` is `flushSync`.
import { render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import type { DataGridProps, DataGridRef } from '../../src';
import type { Person } from '../fixtures';
import ThemedGrid from './fixtures/ThemedGrid.svelte';

function renderGrid(props: Partial<DataGridProps<Person>> = {}) {
  const ref: { current: DataGridRef<Person> | null } = { current: null };
  render(ThemedGrid, { density: 'compact', grid: props, onGrid: (api: DataGridRef<Person>) => (ref.current = api) });
  return ref;
}
const shown = () => document.querySelector('[data-dg-density]')!.getAttribute('data-dg-density');

describe('density on DataGridThemeProvider', () => {
  it('is the density a grid starts with', () => {
    const ref = renderGrid();
    expect(shown()).toBe('compact');
    expect(ref.current!.getConfig().density).toBe('compact');
  });

  it('gives way to the grid’s own initialConfig, which keeps its other settings', () => {
    renderGrid({ initialConfig: { density: 'comfortable' } });
    expect(shown()).toBe('comfortable');
  });

  it('works beside an initialConfig that says nothing about density', () => {
    const ref = renderGrid({ initialConfig: { sorting: [{ id: 'firstName', desc: true }] } });
    expect(shown()).toBe('compact');
    expect(ref.current!.getConfig().sorting).toEqual([{ id: 'firstName', desc: true }]);
  });

  it('gives way to the user’s choice, and is what resetting goes back to', () => {
    const ref = renderGrid();
    flushSync(() => ref.current!.setConfig({ density: 'standard' }));
    expect(shown()).toBe('standard');
    flushSync(() => ref.current!.resetConfig());
    expect(shown()).toBe('compact');
  });
});
