// Twin of React's ApiRenames.test.tsx. React's probe component becomes renderHook. Blocks land with their features
// (Phase 4): column events with group 2; getFilterOptions context with group 3 ('…stays current' with the sidebar's
// Filters tab, group 5); 'cellSelection={false}…' and 'selectAll takes an options object' with group 4; the detail
// props with group 11, loadMoreThreshold with 14, expandAll with 9, default hotkeys with 16 (FEATURE_PARITY §9).
import { describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, waitFor as waitForDom } from '@testing-library/svelte';
import { act, renderHook, waitFor } from '../renderHook.svelte';
import { createDataGrid, DataGrid, type GridColumnDef, type UseDataGridOptions } from '../../src';

interface Item {
  id: string;
  a: string;
  b: string;
}
const data: Item[] = [
  { id: '1', a: 'A1', b: 'B1' },
  { id: '2', a: 'A2', b: 'B2' },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'a', header: 'A' },
  { accessorKey: 'b', header: 'B' },
];

function renderHeadless(options: Partial<UseDataGridOptions<Item>> = {}) {
  const { result } = renderHook(() => createDataGrid<Item>({ columns, data, getRowId: (r) => r.id, ...options }));
  return () => result.current;
}

describe('column events use the onXChange names', () => {
  test('onColumnOrderChange gets the new order and the moved column', () => {
    const onColumnOrderChange = vi.fn();
    const grid = renderHeadless({ onColumnOrderChange });
    act(() => void grid().actions.moveColumn('b', 'a'));
    expect(onColumnOrderChange).toHaveBeenCalledWith(['b', 'a'], { columnId: 'b' });
  });

  test('onColumnPinningChange gets the whole pinning and what changed', () => {
    const onColumnPinningChange = vi.fn();
    const grid = renderHeadless({ onColumnPinningChange });
    act(() => grid().actions.pinColumn('b', 'left'));
    expect(onColumnPinningChange).toHaveBeenCalledWith({ left: ['b'], right: [] }, { columnIds: ['b'], side: 'left' });
  });

  test('onColumnSizingChange gets the sizes', async () => {
    const onColumnSizingChange = vi.fn();
    const grid = renderHeadless({ onColumnSizingChange });
    act(() => grid().table.setColumnSizing({ a: 222 }));
    await waitFor(() => expect(onColumnSizingChange).toHaveBeenCalledWith(expect.objectContaining({ a: 222 })));
  });
});

describe('getFilterOptions context', () => {
  test('gets an abort signal and the other columns\' filters; closing the filter aborts the request', async () => {
    const seen: { signal?: AbortSignal; columnFilters?: unknown; globalFilter?: string } = {};
    const getFilterOptions = vi.fn((_id: string, ctx: { signal: AbortSignal; columnFilters: unknown; globalFilter: string }) => {
      Object.assign(seen, ctx);
      return new Promise<string[]>(() => undefined);
    });
    const setColumns: GridColumnDef<Item>[] = [
      { accessorKey: 'a', header: 'A', meta: { filterType: 'set' } },
      { accessorKey: 'b', header: 'B' },
    ];
    const bFilter = { id: 'b', value: { kind: 'text' as const, op: 'contains' as const, value: 'B' } };
    const aFilter = { id: 'a', value: { kind: 'set' as const, values: ['A1'] } };
    render(DataGrid<Item>, {
      columns: setColumns,
      fetchPage: async () => ({ rows: data }),
      getRowId: (r: Item) => r.id,
      getFilterOptions,
      initialConfig: { columnFilters: [aFilter, bFilter], globalFilter: 'x' },
    });
    await fireEvent.click(await screen.findByRole('button', { name: 'Filter A' }));
    await waitForDom(() => expect(getFilterOptions).toHaveBeenCalledTimes(1));
    expect(getFilterOptions.mock.calls[0]![0]).toBe('a');
    expect(seen.columnFilters).toEqual([bFilter]);
    expect(seen.globalFilter).toBe('x');
    expect(seen.signal?.aborted).toBe(false);
    await fireEvent.click(screen.getByRole('button', { name: 'Filter A' }));
    await waitForDom(() => expect(seen.signal?.aborted).toBe(true));
  });
});

describe('getFilterOptions context stays current', () => {
  test('an open set filter asks again when another filter or the search changes', async () => {
    const getFilterOptions = vi.fn((_id: string, _ctx: { columnFilters: unknown; globalFilter: string }) => ['A1', 'A2']);
    const { component: ref } = render(DataGrid<Item>, {
      columns: [
        { accessorKey: 'a', header: 'A', meta: { filterType: 'set' } },
        { accessorKey: 'b', header: 'B' },
      ],
      // A data source that keeps its rows while it refetches (React Query's placeholderData): the row count never changes.
      dataSource: { rows: data, hasNextPage: false, isFetching: false, isLoading: false, error: null, fetchNextPage: () => undefined, retry: () => undefined },
      getRowId: (r: Item) => r.id,
      getFilterOptions,
      sidebar: { filters: true, defaultTab: 'filters' },
      initialConfig: { sidebarOpen: true },
    });
    await waitForDom(() => expect(getFilterOptions).toHaveBeenCalled());
    const bFilter = { id: 'b', value: { kind: 'text' as const, op: 'contains' as const, value: 'B' } };
    act(() => ref.setConfig({ columnFilters: [bFilter], globalFilter: 'q' }));
    await waitForDom(() =>
      expect(getFilterOptions).toHaveBeenLastCalledWith('a', expect.objectContaining({ columnFilters: [bFilter], globalFilter: 'q' })),
    );
  });
});

describe('renamed props', () => {
  test('cellSelection={false} turns cell range selection off', () => {
    const grid = renderHeadless({ cellSelection: false });
    expect(grid().table.options.enableCellSelection).toBe(false);
  });
});

describe('ref selectAll and expandAll', () => {
  test('selectAll takes an options object', () => {
    const { component: ref } = render(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 300, selectionMode: 'multiple' });
    act(() => ref.selectAll({ acrossPages: false }));
    expect(ref.getSelectedRows().map((r) => r.id)).toEqual(['1', '2']);
  });
});
