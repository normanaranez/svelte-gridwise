// Svelte-only pinned row tests: what React's twins don't pin (updates from the app, row indexes, layout, the sticky
// stacks the virtualizer scrolls around, stability across prop changes).
import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  amount: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', amount: 10 },
  { id: 'b', name: 'Bob', amount: 20 },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'amount', header: 'Amount', meta: { align: 'right' } },
];
const top: Item[] = [{ id: 'mine', name: 'Me', amount: 99 }];
const bottom: Item[] = [{ id: 'total', name: 'Total', amount: 30 }];

const pinned = (side: 'top' | 'bottom') => Array.from(document.querySelectorAll<HTMLElement>(`[data-pinned="${side}"]`));

function renderGrid(extra: Partial<DataGridProps<Item>> = {}) {
  return render(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 400, pinnedTopRows: top, pinnedBottomRows: bottom, ...extra });
}

afterEach(() => vi.restoreAllMocks());

describe('pinned rows (Svelte)', () => {
  it('follow new pinned rows from the app', async () => {
    const { rerender } = renderGrid();
    await rerender({ pinnedTopRows: [{ id: 'x', name: 'Xi', amount: 1 }, { id: 'y', name: 'Yu', amount: 2 }] });
    expect(pinned('top').map((r) => r.textContent)).toEqual(['Xi1', 'Yu2']);
    expect(pinned('top').map((r) => r.getAttribute('aria-rowindex'))).toEqual(['2', '3']);
    await rerender({ pinnedBottomRows: [] });
    expect(pinned('bottom')).toHaveLength(0);
    expect(document.querySelector('[data-dg-sticky="bottom"]')).toBeNull();
  });

  it('row indexes run header, pinned top, data, pinned bottom', () => {
    renderGrid();
    expect(pinned('top')[0]).toHaveAttribute('aria-rowindex', '2');
    expect(document.querySelector('[data-row-id="a"]')).toHaveAttribute('aria-rowindex', '3');
    expect(pinned('bottom')[0]).toHaveAttribute('aria-rowindex', '5');
  });

  it('pinned rows have no row id, follow column visibility and alignment', () => {
    renderGrid({ initialConfig: { columnVisibility: { name: false } } });
    const row = pinned('top')[0]!;
    expect(row).not.toHaveAttribute('data-row-id');
    expect(row.querySelector('[data-col-id="name"]')).toBeNull();
    expect(row.querySelector('[data-col-id="amount"]')!.className).toContain('justify-end');
  });

  it('a system column gives an empty cell', () => {
    renderGrid({ selectionMode: 'multiple', checkboxSelection: true });
    const cells = pinned('top')[0]!.querySelectorAll('[role="gridcell"]');
    expect(cells).toHaveLength(3);
    expect(cells[0]!.textContent).toBe('');
  });

  it('the header and top rows share one sticky block; the bottom rows share theirs with the totals', () => {
    renderGrid({ showFooterTotals: true, columns: [columns[0]!, { ...columns[1]!, meta: { aggregation: 'sum' } }] });
    const topBlock = document.querySelector('[data-dg-sticky="top"]')!;
    expect(topBlock.querySelector('[role="columnheader"]')).not.toBeNull();
    expect(topBlock.contains(pinned('top')[0]!)).toBe(true);
    const bottomBlock = screen.getByRole('grid').querySelector(':scope > [data-dg-sticky="bottom"]')!;
    expect(bottomBlock.contains(pinned('bottom')[0]!)).toBe(true);
    expect(bottomBlock.textContent).toContain('30');
    expect(bottomBlock.lastElementChild).not.toBe(pinned('bottom')[0]!.parentElement);
  });

  it('both sticky blocks sit directly in the scroll element, where the stacks are measured', () => {
    renderGrid();
    const grid = screen.getByRole('grid');
    expect(grid.querySelector(':scope > [data-dg-sticky="top"]')).not.toBeNull();
    expect(grid.querySelector(':scope > [data-dg-sticky="bottom"]')).not.toBeNull();
  });

  it('pages leave pinned rows alone: shown on every page and not counted', () => {
    renderGrid({ pagination: true, pageSize: 1 });
    expect(document.querySelectorAll('[data-row-id]')).toHaveLength(1);
    expect(pinned('top')).toHaveLength(1);
    expect(pinned('bottom')).toHaveLength(1);
  });

  it('pinned cells never open an editor', async () => {
    renderGrid({ columns: [{ ...columns[0]!, meta: { editable: true } }, columns[1]!] });
    const cell = pinned('top')[0]!.querySelector<HTMLElement>('[data-col-id="name"]')!;
    await fireEvent.dblClick(cell);
    await fireEvent.keyDown(cell, { key: 'Enter' });
    expect(pinned('top')[0]!.querySelector('input')).toBeNull();
    expect(document.querySelector('[data-editing]')).toBeNull();
    expect(pinned('top')[0]!.textContent).toBe('Me99');
  });

  it('an unrelated prop change keeps the pinned rows', async () => {
    const { rerender } = renderGrid();
    const row = pinned('top')[0];
    await rerender({ onRowClick: () => {} });
    expect(pinned('top')[0]).toBe(row);
  });
});
