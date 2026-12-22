// Svelte-only: what React gets from re-rendering, checked for createDataGrid's getters and actions (Phase 3 review).
import { flushSync } from 'svelte';
import { QueryClient, setQueryClientContext } from '@tanstack/svelte-query';
import { createGridInfiniteQuery } from '../../src/svelteQuery.svelte';
import { act, renderHook } from '../renderHook.svelte';
import { createDataGrid, type UseDataGridOptions } from '../../src/core/useDataGrid.svelte';
import type { GridColumnDef } from '../../src/types';

interface Item {
  id: string;
  name: string;
  age: number;
  path?: string[];
}
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age' },
];
const items: Item[] = [
  { id: 'a', name: 'Ada', age: 1 },
  { id: 'b', name: 'Bob', age: 2 },
];

function setup(extra: Partial<UseDataGridOptions<Item>> = {}) {
  return renderHook((p: { data: Item[] }) => createDataGrid<Item>(() => ({ columns, data: p.data, getRowId: (r) => r.id, ...extra })), {
    initialProps: { data: items },
  });
}

/** Runs `fn` in an effect and returns how often it ran. */
function effectRuns(fn: () => void) {
  let runs = 0;
  const stop = $effect.root(() => {
    $effect(() => {
      runs++;
      if (runs > 20) throw new Error('effect loop');
      fn();
    });
  });
  flushSync();
  return { runs: () => runs, stop };
}

/** The latest value of `fn`, tracked in an effect (as a template would read it). */
function tracked<T>(fn: () => T) {
  let value!: T;
  const stop = $effect.root(() => {
    $effect(() => {
      value = fn();
    });
  });
  flushSync();
  return { get: () => value, stop };
}

describe('createDataGrid reactivity', () => {
  it('options built from props in a getter can be passed through initialProps (no eager read)', () => {
    expect(() => setup()).not.toThrow();
  });

  it('keeps the TanStack column definitions across state changes', () => {
    const { result } = setup();
    const before = result.current.table.options.columns;
    const defaults = result.current.table.options.defaultColumn;
    act(() => result.current.actions.setSorting([{ id: 'age', desc: true }]));
    act(() => result.current.actions.setDensity('compact'));
    expect(result.current.table.options.columns).toBe(before);
    expect(result.current.table.options.defaultColumn).toBe(defaults);
  });

  it('an action called from an effect runs once', () => {
    const { result } = setup({ selectionMode: 'multiple' });
    const density = effectRuns(() => result.current.actions.setDensity('compact'));
    const sort = effectRuns(() => result.current.actions.setSorting([{ id: 'age', desc: false }]));
    const rows = effectRuns(() => result.current.selection.setRows(['a'], true));
    const toggle = effectRuns(() => result.current.selection.toggle('b'));
    expect([density.runs(), sort.runs(), rows.runs(), toggle.runs()]).toEqual([1, 1, 1, 1]);
    [density, sort, rows, toggle].forEach((e) => e.stop());
  });

  it('an inline treeData option does not rebuild the column model when data changes', () => {
    const { result, rerender } = renderHook(
      (p: { data: Item[] }) =>
        createDataGrid<Item>(() => ({ columns, data: p.data, getRowId: (r) => r.id, treeData: { getDataPath: (r: Item) => r.path ?? [r.id] } })),
      { initialProps: { data: items } },
    );
    const index = result.current.columnIndex;
    rerender({ data: [...items, { id: 'c', name: 'Cy', age: 3 }] });
    expect(result.current.columnIndex).toBe(index);
  });

  it('selectedRows, getPinSide and getAlign stay current where they are tracked', () => {
    const { result, rerender } = setup({ selectionMode: 'multiple' });
    act(() => result.current.selection.selectAllAcrossPages());
    const selected = tracked(() => result.current.selection.selectedRows().map((r) => r.name).join());
    const pin = tracked(() => result.current.actions.getPinSide('name'));
    const align = tracked(() => result.current.actions.getAlign('age').align);
    rerender({ data: [{ id: 'a', name: 'Ada2', age: 1 }, ...items.slice(1), { id: 'c', name: 'Cy', age: 3 }] });
    act(() => result.current.actions.pinColumn('name', 'left'));
    act(() => result.current.actions.setAlign('age', 'cell', 'center'));
    expect(selected.get()).toBe('Ada2,Bob,Cy');
    expect(pin.get()).toBe('left');
    expect(align.get()).toBe('center');
    [selected, pin, align].forEach((t) => t.stop());
  });

  it('checking which rows have a detail does not rebuild the options per row', () => {
    let reads = 0;
    const many = Array.from({ length: 200 }, (_, i) => ({ id: `r${i}`, name: `n${i}`, age: i }));
    const { result } = renderHook(() =>
      createDataGrid<Item>(() => {
        reads++;
        return { columns, data: many, getRowId: (r) => r.id, renderDetail: (() => null) as never, hasDetail: (r: Item) => r.age % 2 === 0 };
      }),
    );
    reads = 0;
    const expandable = result.current.rows.filter((r) => r.getCanExpand()).length;
    expect(expandable).toBe(100);
    expect(reads).toBeLessThan(10);
  });

  it('the query adapter setters run once when called from an effect', () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const fetchPage = async () => ({ rows: [], nextCursor: null });
    const { result } = renderHook(() => {
      setQueryClientContext(client);
      return createGridInfiniteQuery<Item>({ queryKey: ['loop'], fetchPage });
    });
    const sort = effectRuns(() => result.current.gridProps.onSortChange([{ id: 'age', desc: true }]));
    const filter = effectRuns(() => result.current.gridProps.onFilterChange([], 'x'));
    expect([sort.runs(), filter.runs()]).toEqual([1, 1]);
    [sort, filter].forEach((e) => e.stop());
    client.clear();
  });
});
