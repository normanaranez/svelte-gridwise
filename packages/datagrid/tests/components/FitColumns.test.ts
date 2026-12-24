// Twin of React's FitColumns.test.tsx. React's `ref` is the component `render` returns (the `bind:this` exports) and
// `act` is `flushSync`.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { DataGrid, type DataGridProps, type GridColumnDef } from '../../src';

// tests/setup.ts makes every element 1200px wide.
const WIDTH = 1200;

interface Item {
  id: string;
  name: string;
  email: string;
  age: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', email: 'ada@example.com', age: 30 },
  { id: 'b', name: 'Bob', email: 'bob@example.com', age: 40 },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', size: 100 },
  { accessorKey: 'email', header: 'Email', size: 200 },
  { accessorKey: 'age', header: 'Age', size: 100 },
];

const renderGrid = (extra: Partial<DataGridProps<Item>> = {}) =>
  render(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 400, ...extra }).component;
const width = (id: string) => parseFloat(document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!.style.width);

describe('size columns to fit', () => {
  it('ref.sizeColumnsToFit() fills the grid width, keeping the columns in proportion', () => {
    const ref = renderGrid();
    flushSync(() => ref.sizeColumnsToFit());
    expect([width('name'), width('email'), width('age')]).toEqual([300, 600, 300]);
  });

  it('never passes a column’s maxSize or goes under its minSize', () => {
    const ref = renderGrid({
      columns: [
        { accessorKey: 'name', header: 'Name', size: 100, maxSize: 150 },
        { accessorKey: 'email', header: 'Email', size: 200 },
        { accessorKey: 'age', header: 'Age', size: 100, minSize: 90 },
      ],
    });
    flushSync(() => ref.sizeColumnsToFit());
    expect(width('name')).toBe(150);
    expect(width('age')).toBeGreaterThanOrEqual(90);
    expect(width('name') + width('email') + width('age')).toBe(WIDTH);
  });

  it('meta.fit false, unresizable and built-in columns keep their widths and leave the rest to the others', () => {
    const ref = renderGrid({
      selectionMode: 'multiple',
      checkboxSelection: true,
      columns: [
        { accessorKey: 'name', header: 'Name', size: 100, meta: { fit: false } },
        { accessorKey: 'email', header: 'Email', size: 200 },
        { accessorKey: 'age', header: 'Age', size: 80, meta: { resizable: false } },
      ],
    });
    const checkbox = width('__select__');
    flushSync(() => ref.sizeColumnsToFit());
    expect(width('name')).toBe(100);
    expect(width('age')).toBe(80);
    expect(width('__select__')).toBe(checkbox);
    expect(width('email')).toBe(WIDTH - 100 - 80 - checkbox);
  });

  it('hidden columns take no part', () => {
    const ref = renderGrid({ initialConfig: { columnVisibility: { age: false } } });
    flushSync(() => ref.sizeColumnsToFit());
    expect([width('name'), width('email')]).toEqual([400, 800]);
  });

  it('fitColumns fits on first render without adding an undo step', async () => {
    const ref = renderGrid({ fitColumns: true });
    await waitFor(() => expect(width('name') + width('email') + width('age')).toBe(WIDTH));
    expect(ref.canUndo()).toBe(false);
  });

  it('fitColumns fits again when a column is hidden', async () => {
    const ref = renderGrid({ fitColumns: true });
    await waitFor(() => expect(width('age')).toBe(300));
    flushSync(() => ref.setConfig({ columnVisibility: { age: false } }));
    await waitFor(() => expect(width('name') + width('email')).toBe(WIDTH));
  });

  it('the header menu’s "Size columns to fit" fits the columns, and undo restores the widths', async () => {
    const ref = renderGrid();
    await fireEvent.click(screen.getByRole('button', { name: 'Name column menu' }));
    await fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Size columns to fit' }));
    expect(width('name') + width('email') + width('age')).toBe(WIDTH);
    flushSync(() => ref.undo());
    expect([width('name'), width('email'), width('age')]).toEqual([100, 200, 100]);
  });
});
