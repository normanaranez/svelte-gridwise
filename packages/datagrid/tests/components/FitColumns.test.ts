// Twin of React's FitColumns.test.tsx. React's `ref` is the component `render` returns (the `bind:this` exports) and
// `act` is `flushSync`. Two tests land later: 'meta.fit false, unresizable and built-in columns keep their widths…'
// with the checkbox column (Phase 4 group 4), 'the header menu's "Size columns to fit"…' with the menu (group 5).
import { render, waitFor } from '@testing-library/svelte';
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
});
