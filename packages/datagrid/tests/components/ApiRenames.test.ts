// Twin of React's ApiRenames.test.tsx. React's probe component becomes renderHook. Blocks land with their features
// (Phase 4): column events with group 2 (here); cellSelection with group 4; detail props with group 11;
// loadMoreThreshold with group 14; selectAll/expandAll with groups 4 and 9; default hotkeys with group 16;
// getFilterOptions with group 3 (FEATURE_PARITY §9).
import { describe, expect, test, vi } from 'vitest';
import { act, renderHook, waitFor } from '../renderHook.svelte';
import { createDataGrid, type GridColumnDef, type UseDataGridOptions } from '../../src';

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
