// Svelte-only: React covers persistence through `useGridConfig`/`views` unit tests (twinned in tests/unit) and the
// ref through other files. These pin the `<DataGrid>` wiring: storage in and out, migrations, the default view,
// and the config ref functions.
import { render, screen, waitFor } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, memoryStorageAdapter, type DataGridProps, type StorageAdapter } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) => {
  const utils = render(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId: (r: Person) => r.id, ...props });
  return { ref: utils.component, ...utils };
};
const ageHeader = () => screen.getByRole('columnheader', { name: /Age/ });

describe('persistence', () => {
  it('saves the layout under <storageKey>:config, and a new grid loads it', async () => {
    const storage = memoryStorageAdapter();
    const first = renderGrid({ storage, storageKey: 'people' });
    flushSync(() => first.ref.setConfig({ sorting: [{ id: 'age', desc: true }] }));
    await waitFor(() => expect(storage.data.get('people:config')).toContain('"age"'));
    first.unmount();
    renderGrid({ storage, storageKey: 'people' });
    await waitFor(() => expect(ageHeader()).toHaveAttribute('aria-sort', 'descending'));
  });

  it('loads from an async adapter once it resolves', async () => {
    let resolve!: (v: string) => void;
    const storage: StorageAdapter = {
      get: (key) => (key === 'datagrid:config' ? new Promise<string>((r) => (resolve = r)) : Promise.resolve(null)),
      set: vi.fn(),
      remove: vi.fn(),
    };
    const { ref } = renderGrid({ storage });
    expect(ageHeader()).not.toHaveAttribute('aria-sort', 'descending');
    resolve(JSON.stringify({ version: 1, sorting: [{ id: 'age', desc: true }] }));
    await waitFor(() => expect(ageHeader()).toHaveAttribute('aria-sort', 'descending'));
    expect(ref.getConfig().sorting).toEqual([{ id: 'age', desc: true }]);
  });

  it('a config the React grid stored loads unchanged, its schema migrations included', async () => {
    // As @gridwise/react 4.7 writes it before schema 2: the short number operator.
    const stored = {
      version: 1,
      schemaVersion: 1,
      columnOrder: [],
      columnSizing: { age: 140 },
      columnVisibility: { city: false },
      columnPinning: { left: ['firstName'], right: [] },
      sorting: [{ id: 'age', desc: false }],
      columnFilters: [{ id: 'age', value: { kind: 'number', op: 'gte', value: 10 } }],
      alignment: {},
    };
    const storage = memoryStorageAdapter({ 'datagrid:config': JSON.stringify(stored) });
    const { ref } = renderGrid({ storage });
    await waitFor(() => expect(ref.getConfig().sorting).toEqual([{ id: 'age', desc: false }]));
    const config = ref.getConfig();
    expect(config.columnSizing).toEqual({ age: 140 });
    expect(config.columnVisibility).toEqual({ city: false });
    expect(config.columnPinning.left).toEqual(['firstName']);
    expect(config.columnFilters).toEqual([{ id: 'age', value: { kind: 'number', op: 'greaterThanOrEqual', value: 10 } }]);
  });

  it('runs migrate on a config stored under an older configVersion', async () => {
    const storage = memoryStorageAdapter({ 'datagrid:config': JSON.stringify({ version: 1, sorting: [{ id: 'age', desc: false }] }) });
    const migrate = vi.fn(() => ({ sorting: [{ id: 'age', desc: true }] }));
    const { ref } = renderGrid({ storage, configVersion: 2, migrate });
    await waitFor(() => expect(ref.getConfig().sorting).toEqual([{ id: 'age', desc: true }]));
    expect(migrate).toHaveBeenCalledWith(expect.objectContaining({ version: 1 }), 1);
  });

  it('applies the stored default view once the layout has loaded', async () => {
    const view = {
      id: 'v1',
      name: 'Oldest first',
      config: { version: 1, sorting: [{ id: 'age', desc: true }] },
    };
    const storage = memoryStorageAdapter({ 'datagrid:views': JSON.stringify({ views: [view], activeViewId: null, defaultViewId: 'v1' }) });
    const { ref } = renderGrid({ storage });
    await waitFor(() => expect(ref.views.activeView?.id).toBe('v1'));
    expect(ref.getConfig().sorting).toEqual([{ id: 'age', desc: true }]);
  });

  it('waits for an async layout before applying the default view, so the stored layout does not replace it', async () => {
    let resolveConfig!: (v: string) => void;
    const view = { id: 'v1', name: 'Oldest first', config: { version: 1, sorting: [{ id: 'age', desc: true }] } };
    const storage: StorageAdapter = {
      get: (key) =>
        key === 'datagrid:config'
          ? new Promise<string>((r) => (resolveConfig = r))
          : JSON.stringify({ views: [view], activeViewId: null, defaultViewId: 'v1' }),
      set: vi.fn(),
      remove: vi.fn(),
    };
    const { ref } = renderGrid({ storage });
    resolveConfig(JSON.stringify({ version: 1, sorting: [{ id: 'age', desc: false }] }));
    await waitFor(() => expect(ref.views.activeView?.id).toBe('v1'));
    expect(ref.getConfig().sorting).toEqual([{ id: 'age', desc: true }]);
  });

  it('does not apply the default view over an active one', async () => {
    const views = [
      { id: 'v1', name: 'Oldest first', config: { version: 1, sorting: [{ id: 'age', desc: true }] } },
      { id: 'v2', name: 'Youngest first', config: { version: 1, sorting: [{ id: 'age', desc: false }] } },
    ];
    const storage = memoryStorageAdapter({
      'datagrid:config': JSON.stringify({ version: 1, sorting: [{ id: 'age', desc: false }] }),
      'datagrid:views': JSON.stringify({ views, activeViewId: 'v2', defaultViewId: 'v1' }),
    });
    const { ref } = renderGrid({ storage });
    await waitFor(() => expect(ref.views.activeView?.id).toBe('v2'));
    expect(ref.getConfig().sorting).toEqual([{ id: 'age', desc: false }]);
  });

  it('initialConfig sets the starting layout, and onConfigChange reports a change with its source', () => {
    const onConfigChange = vi.fn();
    const { ref } = renderGrid({ initialConfig: { sorting: [{ id: 'age', desc: true }] }, onConfigChange });
    expect(ageHeader()).toHaveAttribute('aria-sort', 'descending');
    flushSync(() => ref.setConfig({ sorting: [] }));
    expect(onConfigChange).toHaveBeenLastCalledWith(expect.objectContaining({ sorting: [] }), { type: 'set', source: 'api' });
  });

  it('exportConfig and importConfig round-trip the layout; invalid JSON is ignored', () => {
    const { ref } = renderGrid();
    flushSync(() => ref.setConfig({ sorting: [{ id: 'age', desc: true }], columnVisibility: { city: false } }));
    const json = ref.exportConfig();
    expect(JSON.parse(json).sorting).toEqual([{ id: 'age', desc: true }]);
    flushSync(() => ref.resetConfig());
    expect(ref.getConfig().sorting).toEqual([]);
    flushSync(() => ref.importConfig(json));
    expect(ref.getConfig().sorting).toEqual([{ id: 'age', desc: true }]);
    expect(ref.getConfig().columnVisibility).toEqual({ city: false });
    flushSync(() => ref.importConfig('{not json'));
    expect(ref.getConfig().sorting).toEqual([{ id: 'age', desc: true }]);
  });

  it('resetConfig restores initialConfig and can be undone', () => {
    const { ref } = renderGrid({ initialConfig: { sorting: [{ id: 'age', desc: true }] } });
    flushSync(() => ref.setConfig({ sorting: [] }));
    flushSync(() => ref.resetConfig());
    expect(ref.getConfig().sorting).toEqual([{ id: 'age', desc: true }]);
    flushSync(() => ref.undo());
    expect(ref.getConfig().sorting).toEqual([]);
  });

  it('saves the user views under <storageKey>:views', async () => {
    const storage = memoryStorageAdapter();
    const { ref } = renderGrid({ storage, storageKey: 'people' });
    flushSync(() => ref.views.saveAsNew('Mine'));
    await waitFor(() => expect(storage.data.get('people:views')).toContain('"Mine"'));
  });
});
