// Svelte-only (Phase 7 audit, S2): instance members FEATURE_PARITY §3 listed as "covered by the Phase 4 component twins"
// that no test pinned on their own. Each asserts what the member's JSDoc in `core/useDataGrid.svelte.ts` (React's
// `core/useDataGrid.ts`) promises.
import { describe, expect, it, vi } from 'vitest';
import { createDataGrid, type DataGridInstance, type ExternalDataSource, type UseDataGridOptions } from '../../src';
import { act, renderHook, waitFor } from '../renderHook.svelte';
import { groupedColumns, makePeople, type Person } from '../fixtures';

const people = makePeople(4);
function headless(extra: Partial<UseDataGridOptions<Person>> = {}) {
  const { result } = renderHook(() =>
    createDataGrid<Person>(() => ({ columns: groupedColumns, data: people, getRowId: (r: Person) => r.id, ...extra }) as UseDataGridOptions<Person>),
  );
  return () => result.current as DataGridInstance<Person>;
}

describe('columnIndex', () => {
  it('holds every column and column group by id, as nodes of the column tree', () => {
    const grid = headless();
    const index = grid().columnIndex;
    expect([...index.keys()].sort()).toEqual(['age', 'city', 'details', 'firstName', 'joined', 'lastName', 'name']);
    expect(index.get('name')).toMatchObject({ id: 'name', parentId: null });
    expect(index.get('name')!.children.map((c) => c.id)).toEqual(['firstName', 'lastName']);
    expect(index.get('city')).toMatchObject({ id: 'city', parentId: 'details', children: [] });
    expect(index.get('joined')).toMatchObject({ parentId: null, children: [] });
  });
});

describe('cyclePin', () => {
  it('steps a column unpinned → left → right → unpinned', () => {
    const grid = headless();
    const side = () => grid().actions.getPinSide('joined');
    expect(side()).toBe(false);
    act(() => grid().actions.cyclePin('joined'));
    expect(side()).toBe('left');
    expect(grid().config.columnPinning.left).toEqual(['joined']);
    act(() => grid().actions.cyclePin('joined'));
    expect(side()).toBe('right');
    expect(grid().config.columnPinning).toEqual({ left: [], right: ['joined'] });
    act(() => grid().actions.cyclePin('joined'));
    expect(side()).toBe(false);
    expect(grid().config.columnPinning).toEqual({ left: [], right: [] });
  });

  it('pins a column group as a whole', () => {
    const grid = headless();
    act(() => grid().actions.cyclePin('details'));
    expect(grid().config.columnPinning.left).toEqual(['age', 'city']);
  });
});

describe('resetColumn', () => {
  it("resets a column's width, visibility, alignment and pinning to the defaults, and leaves the others alone", () => {
    const grid = headless();
    act(() => {
      grid().actions.setColumnSizes({ age: 300, city: 222 });
      grid().actions.setVisibility(['age'], false);
      grid().actions.setAlign('age', 'cell', 'right');
      grid().actions.pinColumn('joined', 'right');
      grid().actions.setAlign('joined', 'cell', 'center');
    });
    act(() => grid().actions.resetColumn('age'));
    const c = grid().config;
    expect(c.columnSizing.age).toBeUndefined();
    expect(c.columnVisibility.age).not.toBe(false);
    expect(c.alignment.age).toBeUndefined();
    // Untouched: another column's width, pinning and alignment.
    expect(c.columnSizing.city).toBe(222);
    expect(c.columnPinning.right).toEqual(['joined']);
    expect(c.alignment.joined).toEqual({ align: 'center' });
    act(() => grid().actions.resetColumn('joined'));
    expect(grid().config.columnPinning.right).toEqual([]);
    expect(grid().config.alignment.joined).toBeUndefined();
  });

  it('resets a group and every column in it', () => {
    const grid = headless();
    act(() => {
      grid().actions.setColumnSizes({ firstName: 300, lastName: 310, age: 99 });
      grid().actions.setAlign('name', 'header', 'center');
      grid().actions.pinColumn('name', 'left');
    });
    act(() => grid().actions.resetColumn('name'));
    const c = grid().config;
    expect(c.columnSizing).toEqual({ age: 99 });
    expect(c.alignment.name).toBeUndefined();
    expect(c.columnPinning.left).toEqual([]);
  });
});

describe('cross-pin-zone moves', () => {
  it('a top-level column dropped on a pinned one takes its pin side, and reports both changes', () => {
    const onColumnPinningChange = vi.fn();
    const onColumnOrderChange = vi.fn();
    const grid = headless({ onColumnPinningChange, onColumnOrderChange });
    act(() => grid().actions.pinColumn('name', 'left'));
    let moved = false;
    act(() => (moved = grid().actions.moveColumn('joined', 'name')));
    expect(moved).toBe(true);
    expect(grid().actions.getPinSide('joined')).toBe('left');
    expect(grid().config.columnPinning.left).toEqual(['joined', 'firstName', 'lastName']);
    expect(onColumnPinningChange).toHaveBeenLastCalledWith({ left: ['joined', 'firstName', 'lastName'], right: [] }, { columnIds: ['joined'], side: 'left' });
    expect(onColumnOrderChange).toHaveBeenLastCalledWith(expect.arrayContaining(['joined']), { columnId: 'joined' });
  });

  it('a column inside a group never crosses a pin zone', () => {
    const grid = headless();
    act(() => grid().actions.pinColumn('joined', 'left'));
    let moved = true;
    act(() => (moved = grid().actions.moveColumn('age', 'joined')));
    expect(moved).toBe(false);
    expect(grid().actions.getPinSide('age')).toBe(false);
  });
});

describe('data.error', () => {
  it('is the last loading error of fetchPage, and falsy once a retry loads', async () => {
    const boom = new Error('boom');
    const fetchPage = vi.fn().mockRejectedValueOnce(boom).mockResolvedValue({ rows: people, nextCursor: null });
    const grid = headless({ data: undefined, fetchPage });
    await waitFor(() => expect(grid().data.error).toBe(boom));
    expect(grid().data.status).toBe('error');
    act(() => grid().data.retry());
    await waitFor(() => expect(grid().data.status).toBe('success'));
    expect(grid().data.error).toBeFalsy();
  });

  it("is a dataSource's error", () => {
    const boom = new Error('down');
    const dataSource: ExternalDataSource<Person> = {
      rows: [],
      hasNextPage: false,
      isFetching: false,
      isLoading: false,
      error: boom,
      fetchNextPage: () => undefined,
      retry: () => undefined,
    };
    const grid = headless({ data: undefined, dataSource });
    expect(grid().data.error).toBe(boom);
  });

  it('is falsy for client data', () => {
    expect(headless()().data.error).toBeFalsy();
  });
});
