// Svelte-only (Q1): `bind:config` is React's `config` + `onConfigChange` pair as one binding, as Vue's
// `v-model:config` is (`ConfigModel.test.ts` there). The bound value changes exactly when `onConfigChange` fires, with
// the same config, and an app writing it applies it like a controlled `config`. React's own pair is pinned in
// `PublicProps.test.ts` ('controlled config') and `useGridConfig.test.ts`.
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, memoryStorageAdapter, type GridConfig } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';
import BindConfigHost from './fixtures/BindConfigHost.svelte';
import BindConfigDeepHost from './fixtures/BindConfigDeepHost.svelte';

const header = (name: string) => screen.getAllByRole('columnheader').find((h) => h.textContent?.trim().startsWith(name))!;
const rowIds = () => [...document.querySelectorAll<HTMLElement>('[data-row-id]')].map((r) => r.dataset.rowId);
const root = () => document.querySelector<HTMLElement>('.dg-root')!;

describe('bind:config', () => {
  it('sorting from a header updates the bound config', async () => {
    const { component } = render(BindConfigHost);
    expect(component.bound()).toBeUndefined();
    await fireEvent.click(header('Age'));
    expect(component.bound()?.sorting).toEqual([{ id: 'age', desc: false }]);
    expect(screen.getByTestId('bound-sorting')).toHaveTextContent('[{"id":"age","desc":false}]');
  });

  it('the bound value is the config onConfigChange receives, once per change', async () => {
    const onConfigChange = vi.fn();
    const { component } = render(BindConfigHost, { onConfigChange, grid: { toolbarControls: { density: true } } });
    await fireEvent.click(header('Age'));
    expect(onConfigChange).toHaveBeenCalledTimes(1);
    expect(onConfigChange).toHaveBeenCalledWith(component.bound(), { type: 'sort', sorting: [{ id: 'age', desc: false }] });
    await fireEvent.change(screen.getByRole('combobox', { name: 'Density' }), { target: { value: 'compact' } });
    expect(onConfigChange).toHaveBeenCalledTimes(2);
    expect(component.bound()).toBe(onConfigChange.mock.calls[1]![0]);
    expect(component.bound()?.density).toBe('compact');
    expect(root()).toHaveAttribute('data-dg-density', 'compact');
  });

  it('ref changes, undo and redo update the bound config too', async () => {
    const { component } = render(BindConfigHost);
    flushSync(() => component.api().setConfig({ columnVisibility: { city: false } }));
    expect(component.bound()?.columnVisibility).toEqual({ city: false });
    expect(screen.queryAllByRole('columnheader').some((h) => h.textContent?.includes('City'))).toBe(false);
    flushSync(() => component.api().undo());
    expect(component.bound()?.columnVisibility).toEqual({});
    flushSync(() => component.api().redo());
    expect(component.bound()?.columnVisibility).toEqual({ city: false });
  });

  it('writing the bound config applies it like a controlled config', async () => {
    const onConfigChange = vi.fn();
    const { component } = render(BindConfigHost, { onConfigChange });
    await fireEvent.click(screen.getByRole('button', { name: 'Oldest first' }));
    expect(header('Age')).toHaveAttribute('aria-sort', 'descending');
    expect(rowIds()).toEqual(['5', '4', '3', '2', '1']);
    expect(component.api().getConfig().sorting).toEqual([{ id: 'age', desc: true }]);
    // The app's own write is not a grid change, so nothing is reported back.
    expect(onConfigChange).not.toHaveBeenCalled();
  });

  it('a bound config starts the grid on its layout', () => {
    const initial = { ...defaultLayout(), sorting: [{ id: 'age', desc: true }] };
    render(BindConfigHost, { initial });
    expect(header('Age')).toHaveAttribute('aria-sort', 'descending');
    expect(rowIds()).toEqual(['5', '4', '3', '2', '1']);
  });

  it.each([
    ['$state.raw', BindConfigHost],
    ['a deep $state', BindConfigDeepHost],
  ] as const)('an app writing back the config it received (%s) fires onConfigChange once per change and never loops', async (_, Host) => {
    const onConfigChange = vi.fn();
    const { component } = render(Host, { onConfigChange, writeBack: true });
    await fireEvent.click(header('Age'));
    await fireEvent.click(header('Age'));
    await new Promise((r) => setTimeout(r, 50));
    expect(onConfigChange).toHaveBeenCalledTimes(2);
    expect(component.bound()?.sorting).toEqual([{ id: 'age', desc: true }]);
    expect(header('Age')).toHaveAttribute('aria-sort', 'descending');
    // The app's own write of the bound value applies without a report either.
    await fireEvent.click(screen.getByRole('button', { name: 'Oldest first' }));
    await new Promise((r) => setTimeout(r, 50));
    expect(onConfigChange).toHaveBeenCalledTimes(2);
  });

  it('a stored config loads into the bound config', async () => {
    const storage = memoryStorageAdapter({ 'people:config': JSON.stringify({ version: 1, sorting: [{ id: 'age', desc: true }] }) });
    const onConfigChange = vi.fn();
    const { component } = render(BindConfigHost, { onConfigChange, grid: { storage, storageKey: 'people' } });
    await waitFor(() => expect(component.bound()?.sorting).toEqual([{ id: 'age', desc: true }]));
    expect(onConfigChange).toHaveBeenCalledWith(component.bound(), { type: 'set', source: 'storage' });
    expect(header('Age')).toHaveAttribute('aria-sort', 'descending');
  });

  it('changes to a bound config are saved to storage', async () => {
    const storage = memoryStorageAdapter();
    render(BindConfigHost, { grid: { storage, storageKey: 'people' } });
    await fireEvent.click(header('Age'));
    await waitFor(() => expect(storage.data.get('people:config')).toContain('"age"'));
  });

  it("the app's own writes are shown but neither saved to storage nor undoable, as React's controlled config", async () => {
    const storage = memoryStorageAdapter();
    const onConfigChange = vi.fn();
    const { component } = render(BindConfigHost, { onConfigChange, grid: { storage, storageKey: 'people' } });
    await fireEvent.click(screen.getByRole('button', { name: 'Oldest first' }));
    expect(header('Age')).toHaveAttribute('aria-sort', 'descending');
    // Past the 300 ms persist debounce: nothing was written.
    await new Promise((r) => setTimeout(r, 400));
    expect(storage.data.get('people:config')).toBeUndefined();
    // Not a step on the undo stack: undo has nothing to go back to.
    expect(component.api().canUndo()).toBe(false);
    flushSync(() => component.api().undo());
    expect(header('Age')).toHaveAttribute('aria-sort', 'descending');
    expect(component.bound()?.sorting).toEqual([{ id: 'age', desc: true }]);
    expect(onConfigChange).not.toHaveBeenCalled();
    // `setConfig` is the grid's own change: saved and undoable.
    flushSync(() => component.api().setConfig({ sorting: [{ id: 'city', desc: false }] }));
    await waitFor(() => expect(storage.data.get('people:config')).toContain('"sorting":[{"id":"city"'));
    expect(component.api().canUndo()).toBe(true);
  });

  it('with an unset bound config the grid starts from initialConfig, and the first change fills the binding', async () => {
    const { component } = render(BindConfigHost, { grid: { initialConfig: { density: 'compact' } } });
    expect(component.bound()).toBeUndefined();
    expect(root()).toHaveAttribute('data-dg-density', 'compact');
    await fireEvent.click(header('Age'));
    expect(component.bound()).toMatchObject({ density: 'compact', sorting: [{ id: 'age', desc: false }] });
    expect(root()).toHaveAttribute('data-dg-density', 'compact');
  });
});

describe('config without bind:', () => {
  it("shows only what the app applies, as in React: a refused change is not shown, an applied one is", async () => {
    const config = defaultLayout();
    let accept = false;
    const onConfigChange = vi.fn((next: GridConfig) => {
      if (accept) void utils.rerender({ config: next });
    });
    const utils = render(DataGrid<Person>, {
      columns: flatColumns,
      data: makePeople(5),
      getRowId: (r: Person) => r.id,
      config,
      onConfigChange,
    });
    // The app refuses the change: the grid reports it and keeps showing the app's config.
    await fireEvent.click(header('Age'));
    await new Promise((r) => setTimeout(r, 50));
    expect(onConfigChange).toHaveBeenCalledTimes(1);
    expect(onConfigChange.mock.calls[0]![0].sorting).toEqual([{ id: 'age', desc: false }]);
    expect(header('Age')).not.toHaveAttribute('aria-sort', 'ascending');
    expect(rowIds()).toEqual(['1', '2', '3', '4', '5']);
    // The app applies what the grid reports from here on, and the grid follows.
    accept = true;
    await fireEvent.click(header('Age'));
    await waitFor(() => expect(header('Age')).toHaveAttribute('aria-sort', 'ascending'));
    await fireEvent.click(header('Age'));
    await waitFor(() => expect(header('Age')).toHaveAttribute('aria-sort', 'descending'));
    expect(rowIds()).toEqual(['5', '4', '3', '2', '1']);
  });
});

/** The whole layout an uncontrolled grid of the fixture starts with. */
function defaultLayout(): GridConfig {
  const { component, unmount } = render(BindConfigHost);
  const config = component.api().getConfig();
  unmount();
  return config;
}
