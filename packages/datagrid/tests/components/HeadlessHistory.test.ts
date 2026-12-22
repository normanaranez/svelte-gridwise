// Twin of React's HeadlessHistory.test.tsx. React's probe component becomes renderHook (the function runs once while a
// host initialises). The 'ref undo state' block needs <DataGrid> and lands with it in Phase 4.
import { describe, expect, test } from 'vitest';
import { act, renderHook } from '../renderHook.svelte';
import { createDataGrid, type DataGridInstance, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
}
const data: Item[] = [{ id: 'a', name: 'Ada' }];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name', meta: { editable: true } }];

function renderHeadless() {
  const { result } = renderHook(() => createDataGrid<Item>({ columns, data, getRowId: (r) => r.id }));
  return () => result.current;
}
const nameOf = (grid: DataGridInstance<Item>) => grid.rows[0]!.getValue('name');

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
