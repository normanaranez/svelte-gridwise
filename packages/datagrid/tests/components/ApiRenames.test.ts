// Twin of React's ApiRenames.test.tsx. React's probe component becomes renderHook. Blocks land with their features
// (Phase 4): column events with group 2; getFilterOptions context with group 3 ('…stays current' with the sidebar's
// Filters tab, group 5); 'cellSelection={false}…' and 'selectAll takes an options object' with group 4; the detail
// props test and expandAll are ported (master-detail lands with group 11); loadMoreThreshold with 14 (ported), default hotkeys
// with 16. The JSX `renderDetail` is a `createRawSnippet`.
import { describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, waitFor as waitForDom, within } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { act, renderHook, waitFor } from '../renderHook.svelte';
import { createDataGrid, DataGrid, type FetchPageParams, type GridColumnDef, type GridRow, type UseDataGridOptions } from '../../src';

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

describe('default hotkeys', () => {
  test('a grid shortcut cancels the browser action (Ctrl+Shift+R aligns, it does not reload)', async () => {
    render(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id });
    const cell = screen.getByRole('gridcell', { name: 'A1' });
    await fireEvent.mouseDown(cell);
    await fireEvent.mouseUp(cell);
    const allowed = await fireEvent.keyDown(screen.getByRole('grid'), { key: 'R', code: 'KeyR', ctrlKey: true, shiftKey: true });
    expect(allowed).toBe(false);
    await waitForDom(() => expect(screen.getByRole('gridcell', { name: 'A1' }).className).toMatch(/text-right|justify-end/));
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

  test('detailExpandMode and onDetailExpandedChange work like expandMode and onDetailToggle', async () => {
    const onDetailExpandedChange = vi.fn();
    render(DataGrid<Item>, {
      columns,
      data,
      getRowId: (r: Item) => r.id,
      height: 300,
      renderDetail: createRawSnippet((row: () => GridRow<Item>) => ({ render: () => `<p>Detail ${row().original.a}</p>` })),
      detailExpandMode: 'single',
      onDetailExpandedChange,
    });
    const arrowOf = (id: string) => within(document.querySelector<HTMLElement>(`[role="row"][data-row-id="${id}"]`)!).getByRole('button', { name: /Expand row|Collapse row/ });
    await fireEvent.click(arrowOf('1'));
    await fireEvent.click(arrowOf('2'));
    expect(screen.queryByText('Detail A1')).toBeNull();
    expect(screen.getByText('Detail A2')).toBeInTheDocument();
    expect(onDetailExpandedChange.mock.calls.map(([row, open]) => `${row.id}:${open}`)).toEqual(['1:true', '1:false', '2:true']);
  });

  // Svelte-only (Phase 7 audit, FEATURE_PARITY "Data modes"): React's default is 10 rows. With R rows rendered, a first
  // page of R + 10 rows asks for the next one at once and a page of R + 11 doesn't.
  test('loadMoreThreshold defaults to 10 rows', async () => {
    const page = (n: number, start: number) => Array.from({ length: n }, (_, i) => ({ id: String(start + i), a: `A${start + i}`, b: '' }));
    const mount = (size: number) => {
      const fetchPage = vi.fn(async (p: FetchPageParams<number>) => ({ rows: page(size, p.pageParam ?? 0), nextCursor: (p.pageParam ?? 0) + size }));
      const view = render(DataGrid<Item>, { columns, fetchPage, getRowId: (r: Item) => r.id, height: 300 });
      return { fetchPage, view };
    };
    const probe = mount(500);
    await waitForDom(() => expect(document.querySelectorAll('[role="row"][data-row-id]').length).toBeGreaterThan(0));
    const rendered = document.querySelectorAll('[role="row"][data-row-id]').length;
    probe.view.unmount();
    const near = mount(rendered + 10);
    await waitForDom(() => expect(near.fetchPage).toHaveBeenCalledTimes(2));
    near.view.unmount();
    const far = mount(rendered + 11);
    await waitForDom(() => expect(document.querySelectorAll('[role="row"][data-row-id]')).toHaveLength(rendered));
    await new Promise((r) => setTimeout(r, 100));
    expect(far.fetchPage).toHaveBeenCalledTimes(1);
  });

  test('loadMoreThreshold asks for the next page earlier', async () => {
    const page = (start: number) => Array.from({ length: 60 }, (_, i) => ({ id: String(start + i), a: `A${start + i}`, b: '' }));
    const fetchPage = vi.fn(async (p: FetchPageParams<number>) => ({ rows: page(p.pageParam ?? 0), nextCursor: (p.pageParam ?? 0) + 60 }));
    render(DataGrid<Item>, { columns, fetchPage, getRowId: (r: Item) => r.id, height: 300, loadMoreThreshold: 100 });
    await waitForDom(() => expect(fetchPage).toHaveBeenCalledTimes(2));
  });
});

describe('ref selectAll and expandAll', () => {
  test('selectAll takes an options object', () => {
    const { component: ref } = render(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 300, selectionMode: 'multiple' });
    act(() => ref.selectAll({ acrossPages: false }));
    expect(ref.getSelectedRows().map((r) => r.id)).toEqual(['1', '2']);
  });

  test('expandAll and collapseAll open and close row groups', () => {
    const { component: ref } = render(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 300, showGroupPanel: true, initialConfig: { grouping: ['b'] } });
    const dataRows = () => document.querySelectorAll('[role="row"][data-row-id="1"], [role="row"][data-row-id="2"]').length;
    expect(dataRows()).toBe(0);
    act(() => ref.expandAll());
    expect(dataRows()).toBe(2);
    act(() => ref.collapseAll());
    expect(dataRows()).toBe(0);
  });
});
