// Twin of React's CellMenu.test.tsx. React's ref is the component `render` returns. The cell context menu itself
// lands with menus (Phase 4 group 5); 'ref.copySelection' is here with range selection and copy (group 4).
import { fireEvent, render } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  dept: string;
  age: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', dept: 'Sales', age: 30 },
  { id: 'b', name: 'Bob', dept: 'Tech', age: 40 },
  { id: 'c', name: 'Cy', dept: 'Sales', age: 50 },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'dept', header: 'Department' },
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
];

let clipboard: string[] = [];
beforeEach(() => {
  clipboard = [];
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn(async (t: string) => void clipboard.push(t)) } });
});
afterEach(() => vi.restoreAllMocks());

const cell = (rowId: string, colId: string) =>
  document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;

describe('ref.copySelection', () => {
  it('used directly as a click handler, it copies without headers', async () => {
    const { component: ref } = render(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 400 });
    await fireEvent.mouseDown(cell('a', 'name'));
    await fireEvent.mouseEnter(cell('b', 'dept'));
    await fireEvent.mouseUp(cell('b', 'dept'));
    // onclick={grid.copySelection} passes the click event.
    const text = await (ref.copySelection as unknown as (e: unknown) => Promise<string>)({ type: 'click' });
    expect(text).toBe('Ada\tSales\nBob\tTech');
  });
});
