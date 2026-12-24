// Svelte-only master-detail tests, for what React's twins don't cover: the expand column surviving unrelated prop
// changes (inline props are new on every parent update; new column objects would re-create every cell), `detailHeight`,
// a panel whose snippet throws, the arrow not focusing its cell, the ref not reporting a panel a row can't have, the
// row (and its focused cell) surviving a panel opening, and the panel following the grid's width.
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { createRawSnippet, flushSync } from 'svelte';
import { describe, expect, test, vi } from 'vitest';
import { DataGrid, type DataGridProps, type GridColumnDef, type GridRow } from '../../src';

interface Customer {
  id: string;
  name: string;
}
const customers: Customer[] = [
  { id: 'a', name: 'Ada' },
  { id: 'b', name: 'Bob' },
];
const columns: GridColumnDef<Customer>[] = [{ accessorKey: 'name', header: 'Name' }];
const detail = createRawSnippet((row: () => GridRow<Customer>) => ({ render: () => `<p>Orders of ${row().original.name}</p>` }));

const renderGrid = (props: Partial<DataGridProps<Customer>> = {}) =>
  render(DataGrid<Customer>, { columns, data: customers, getRowId: (r: Customer) => r.id, height: 400, renderDetail: detail, ...props });
const arrow = (rowId: string) =>
  document.querySelector<HTMLButtonElement>(`[data-row-id="${rowId}"] [data-col-id="__expand__"] button, [data-row-id="${rowId}"] button[aria-label="Expand row"], [data-row-id="${rowId}"] button[aria-label="Collapse row"]`)!;

describe('master-detail in Svelte', () => {
  test('an unrelated prop change keeps the expand buttons (the system columns are not rebuilt)', async () => {
    const { rerender } = renderGrid();
    const before = arrow('a');
    expect(before).toBeTruthy();
    await rerender({ copyHeaders: true, renderDetail: detail });
    expect(arrow('a')).toBe(before);
  });

  test('pressing the arrow toggles the panel without focusing its cell', async () => {
    renderGrid();
    await fireEvent.mouseDown(arrow('a'));
    await fireEvent.click(arrow('a'));
    expect(document.querySelector('[data-focused]')).toBeNull();
    expect(screen.getByRole('region', { name: /Details for row/ })).toBeInTheDocument();
  });

  test('ref.setDetailExpanded on a row without a detail neither opens it nor reports a change', () => {
    const onDetailExpandedChange = vi.fn();
    const ref = renderGrid({ hasDetail: (r) => r.id !== 'b', onDetailExpandedChange }).component;
    flushSync(() => ref.setDetailExpanded('b', true));
    expect(onDetailExpandedChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('region', { name: /Details for row/ })).toBeNull();
  });

  test('opening and closing a panel keeps the row: the focused cell stays focused and the keys keep working', async () => {
    renderGrid();
    const cell = () => document.querySelector<HTMLElement>('[data-row-id="b"] [role="gridcell"][data-col-id="name"]')!;
    // A mouse press marks the cell focused; keyboard navigation moves DOM focus (as in CellMenu's twin).
    const start = document.querySelector<HTMLElement>('[data-row-id="a"] [role="gridcell"][data-col-id="name"]')!;
    await fireEvent.mouseDown(start);
    await fireEvent.mouseUp(start);
    await fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowDown' });
    const first = cell();
    await waitFor(() => expect(document.activeElement).toBe(first));
    await fireEvent.keyDown(first, { key: 'Enter', altKey: true });
    expect(screen.getByRole('region', { name: /Details for row/ })).toBeInTheDocument();
    expect(cell()).toBe(first);
    expect(first.isConnected).toBe(true);
    await waitFor(() => expect(document.activeElement).toBe(first));
    await fireEvent.keyDown(document.activeElement!, { key: 'Enter', altKey: true });
    expect(screen.queryByRole('region', { name: /Details for row/ })).toBeNull();
    expect(cell()).toBe(first);
  });

  test('an open panel follows the grid when its width changes', async () => {
    const observers: { cb: ResizeObserverCallback; targets: Element[] }[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        targets: Element[] = [];
        constructor(cb: ResizeObserverCallback) {
          observers.push({ cb, targets: this.targets });
        }
        observe(el: Element) {
          this.targets.push(el);
        }
        unobserve() {}
        disconnect() {}
      },
    );
    try {
      renderGrid();
      await fireEvent.click(arrow('a'));
      const panelCell = () => document.querySelector<HTMLElement>('[data-dg-detail]')!;
      await waitFor(() => expect(panelCell().style.width).toBe('1200px'));
      const scroll = screen.getByRole('grid');
      Object.defineProperty(scroll, 'clientWidth', { configurable: true, get: () => 800 });
      flushSync(() => {
        for (const o of observers) if (o.targets.includes(scroll)) o.cb([], {} as ResizeObserver);
      });
      expect(panelCell().style.width).toBe('800px');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test('detailHeight sets the panel height in pixels', async () => {
    renderGrid({ detailHeight: 120 });
    await fireEvent.click(arrow('a'));
    expect(screen.getByRole('region', { name: /Details for row/ }).style.height).toBe('120px');
  });

  test('a panel whose snippet throws shows the error text, and the grid keeps working', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = createRawSnippet(() => ({
      render: () => {
        throw new Error('boom');
      },
    }));
    renderGrid({ renderDetail: broken });
    await fireEvent.click(arrow('a'));
    flushSync();
    expect(screen.getByRole('region', { name: /Details for row/ }).textContent).toBe('Error');
    await fireEvent.click(arrow('b'));
    expect(screen.getAllByRole('region', { name: /Details for row/ })).toHaveLength(2);
    vi.restoreAllMocks();
  });
});
