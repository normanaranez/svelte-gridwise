// Svelte-only: React covers the resize handle in e2e (grid.spec) and the docs; jsdom checks its ARIA, a mouse drag
// (TanStack's handler listens on the document), RTL direction, double-click autosize and that it never sorts. Also
// the part of FitColumns' 'meta.fit false, unresizable and built-in columns…' that needs no checkbox column yet, and
// the ref paths React tests through the header menu (group 5): size-to-fit's undo step and autosizeColumns().
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { DataGrid, type DataGridProps, type GridColumnDef } from '../../src';
import { defaultTheme } from '../../src/theme/presets/default';

interface Item {
  id: string;
  name: string;
  email: string;
  age: number;
}
const data: Item[] = [{ id: 'a', name: 'Ada', email: 'ada@example.com', age: 30 }];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', size: 100 },
  { accessorKey: 'email', header: 'Email', size: 200 },
  { accessorKey: 'age', header: 'Age', size: 100, meta: { resizable: false } },
];
const renderGrid = (extra: Partial<DataGridProps<Item>> = {}) =>
  render(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 400, ...extra }).component;
const headerOf = (id: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!;
const width = (id: string) => parseFloat(headerOf(id).style.width);

async function drag(handle: HTMLElement, dx: number) {
  await fireEvent.mouseDown(handle, { clientX: 100 });
  await fireEvent.mouseMove(document, { clientX: 100 + dx });
  await fireEvent.mouseUp(document, { clientX: 100 + dx });
}

describe('resizing', () => {
  it('a resizable column has a labelled separator with its width; an unresizable one has none', () => {
    renderGrid();
    const handle = screen.getByRole('separator', { name: 'Resize Name' });
    expect(handle).toHaveAttribute('aria-orientation', 'vertical');
    expect(handle).toHaveAttribute('aria-valuenow', '100');
    expect(screen.queryByRole('separator', { name: 'Resize Age' })).toBeNull();
  });

  it('dragging the separator resizes the column and reports the sizes', async () => {
    const onColumnSizingChange = vi.fn();
    renderGrid({ onColumnSizingChange });
    await drag(screen.getByRole('separator', { name: 'Resize Name' }), 50);
    await waitFor(() => expect(width('name')).toBe(150));
    expect(screen.getByRole('separator', { name: 'Resize Name' })).toHaveAttribute('aria-valuenow', '150');
    await waitFor(() => expect(onColumnSizingChange).toHaveBeenCalledWith(expect.objectContaining({ name: 150 })));
  });

  it('in RTL, dragging towards the start widens the column', async () => {
    renderGrid({ dir: 'rtl' });
    await drag(screen.getByRole('separator', { name: 'Resize Name' }), -50);
    await waitFor(() => expect(width('name')).toBe(150));
  });

  it('a click on the separator does not sort the column', async () => {
    const onSortChange = vi.fn();
    renderGrid({ onSortChange });
    await fireEvent.click(screen.getByRole('separator', { name: 'Resize Name' }));
    expect(onSortChange).not.toHaveBeenCalled();
    expect(headerOf('name')).toHaveAttribute('aria-sort', 'none');
  });

  it('double-clicking the separator autosizes the column to its content', async () => {
    renderGrid();
    await fireEvent.dblClick(screen.getByRole('separator', { name: 'Resize Name' }));
    // jsdom measures no content (scrollWidth 0): the header's 48px of controls plus the cell padding remain.
    const padding = defaultTheme.density.standard.cellPaddingX * 2 + 4;
    expect(width('name')).toBe(Math.round(48 + padding));
    expect(width('email')).toBe(200);
  });

  it('meta.fit false and unresizable columns keep their widths when sized to fit', () => {
    const ref = renderGrid({
      columns: [
        { accessorKey: 'name', header: 'Name', size: 100, meta: { fit: false } },
        // React's version leaves 972px to Email after its checkbox column; without one, lift the default 1000px cap.
        { accessorKey: 'email', header: 'Email', size: 200, maxSize: 2000 },
        { accessorKey: 'age', header: 'Age', size: 80, meta: { resizable: false } },
      ],
    });
    flushSync(() => ref.sizeColumnsToFit());
    expect(width('name')).toBe(100);
    expect(width('age')).toBe(80);
    expect(width('email')).toBe(1200 - 100 - 80);
  });

  it('ref.sizeColumnsToFit() records one undo step, and undo restores the widths', () => {
    const ref = renderGrid();
    expect(ref.canUndo()).toBe(false);
    flushSync(() => ref.sizeColumnsToFit());
    expect(width('name')).not.toBe(100);
    expect(ref.canUndo()).toBe(true);
    flushSync(() => ref.undo());
    expect([width('name'), width('email'), width('age')]).toEqual([100, 200, 100]);
    expect(ref.canUndo()).toBe(false);
  });

  it('ref.autosizeColumns() sizes every resizable column and leaves an unresizable one alone', () => {
    const ref = renderGrid();
    flushSync(() => ref.autosizeColumns());
    const autosized = Math.round(48 + defaultTheme.density.standard.cellPaddingX * 2 + 4);
    expect([width('name'), width('email')]).toEqual([autosized, autosized]);
    expect(width('age')).toBe(100);
    flushSync(() => ref.autosizeColumns(['age']));
    expect(width('age')).toBe(100);
  });
});
