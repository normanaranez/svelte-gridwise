// Twin of React's HeadlessHistory.test.tsx. React's probe component becomes renderHook (the function runs once while a
// host initialises). In 'ref undo state' React's ref is the component `render` returns and `act` is `flushSync`.
import { describe, expect, test } from 'vitest';
import { render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { act, renderHook } from '../renderHook.svelte';
import { createDataGrid, DataGrid, type DataGridInstance, type GridColumnDef, type GridConfig } from '../../src';

interface Item {
  id: string;
  name: string;
}
const data: Item[] = [{ id: 'a', name: 'Ada' }];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name', meta: { editable: true } }];

function renderHeadless(onFilterChange?: (filters: GridConfig['columnFilters']) => void) {
  const { result } = renderHook(() => createDataGrid<Item>({ columns, data, getRowId: (r) => r.id, onFilterChange }));
  return () => result.current;
}
const nameOf = (grid: DataGridInstance<Item>) => grid.rows[0]!.getValue('name');

describe('headless filters', () => {
  test('a filter set by an action or through the table keeps only its finished conditions', () => {
    const seen: unknown[] = [];
    const grid = renderHeadless((filters) => seen.push(filters));
    act(() => grid().actions.setColumnFilter('name', { kind: 'text', op: 'contains', value: '', join: 'or', more: [{ op: 'equals', value: 'Ada' }] }));
    expect(grid().config.columnFilters).toEqual([{ id: 'name', value: { kind: 'text', op: 'equals', value: 'Ada' } }]);
    act(() => grid().table.getColumn('name')!.setFilterValue({ kind: 'text', op: 'contains', value: 'A', more: [{ op: 'equals' }] }));
    expect(grid().config.columnFilters).toEqual([{ id: 'name', value: { kind: 'text', op: 'contains', value: 'A' } }]);
    act(() => grid().actions.setColumnFilter('name', { kind: 'text', op: 'contains', value: '' }));
    expect(grid().config.columnFilters).toEqual([]);
    expect(seen).toEqual([
      [{ id: 'name', value: { kind: 'text', op: 'equals', value: 'Ada' } }],
      [{ id: 'name', value: { kind: 'text', op: 'contains', value: 'A' } }],
      [],
    ]);
  });
});

describe('headless history', () => {
  test('history undoes and redoes edits and layout changes on one timeline', () => {
    const grid = renderHeadless();
    expect(grid().history.canUndo).toBe(false);
    act(() => grid().editing.start('a', 'name'));
    act(() => grid().editing.setDraft('a', 'name', 'Zed'));
    act(() => grid().editing.commit());
    expect(nameOf(grid())).toBe('Zed');
    act(() => grid().configApi.setConfig({ density: 'compact' }));
    expect(grid().history.canUndo).toBe(true);

    act(() => grid().history.undo());
    expect(grid().config.density).toBe('standard');
    act(() => grid().history.undo());
    expect(nameOf(grid())).toBe('Ada');
    expect(grid().history.canUndo).toBe(false);
    expect(grid().history.canRedo).toBe(true);
    act(() => grid().history.redo());
    expect(nameOf(grid())).toBe('Zed');
  });

  test('configApi no longer exposes its internal timeline', () => {
    const grid = renderHeadless();
    // @ts-expect-error internal: use grid.history instead
    expect(grid().configApi.peekUndoSeq).toBeUndefined();
    // @ts-expect-error layout-only undo is gone: use grid.history
    expect(grid().configApi.undo).toBeUndefined();
  });
});

describe('ref undo state', () => {
  test('canUndo and canRedo report the timeline', () => {
    const ref = render(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 300 }).component;
    expect(ref.canUndo()).toBe(false);
    flushSync(() => ref.setConfig({ density: 'compact' }));
    expect(ref.canUndo()).toBe(true);
    flushSync(() => ref.undo());
    expect(ref.canUndo()).toBe(false);
    expect(ref.canRedo()).toBe(true);
  });
});
