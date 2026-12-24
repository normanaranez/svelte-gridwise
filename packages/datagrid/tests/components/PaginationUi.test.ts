// Svelte-only pagination and infinite scroll tests: what React's twins don't pin (onScrollEnd, a page size missing from
// the options, the scroll reset and focus rule on a page change, the chevrons' direction classes).
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type FetchPageParams, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  n: number;
}
const items: Item[] = Array.from({ length: 60 }, (_, i) => ({ id: `r${i}`, n: i }));
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'n', header: 'N' }];
const getRowId = (r: Item) => r.id;

describe('infinite scroll (Svelte)', () => {
  it('onScrollEnd fires once when the last row shows and nothing more can load', async () => {
    const onScrollEnd = vi.fn();
    const { rerender } = render(DataGrid<Item>, { columns, data: items.slice(0, 5), getRowId, height: 400, onScrollEnd });
    await waitFor(() => expect(onScrollEnd).toHaveBeenCalledTimes(1));
    await rerender({ data: items.slice(0, 6) });
    await new Promise((r) => setTimeout(r, 150));
    expect(onScrollEnd).toHaveBeenCalledTimes(1);
  });

  it('onScrollEnd waits until the server has no next page', async () => {
    const onScrollEnd = vi.fn();
    let release: (() => void) | undefined;
    const fetchPage = vi.fn(
      (p: FetchPageParams<number>) =>
        new Promise<{ rows: Item[]; nextCursor: number | null }>((resolve) => {
          if (p.pageParam === undefined) resolve({ rows: items.slice(0, 3), nextCursor: 3 });
          else release = () => resolve({ rows: items.slice(3, 5), nextCursor: null });
        }),
    );
    render(DataGrid<Item>, { columns, fetchPage, getRowId, height: 400, onScrollEnd });
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
    expect(onScrollEnd).not.toHaveBeenCalled();
    release!();
    await waitFor(() => expect(onScrollEnd).toHaveBeenCalledTimes(1));
  });
});

describe('pager (Svelte)', () => {
  const renderGrid = (extra: Record<string, unknown> = {}) =>
    render(DataGrid<Item>, { columns, data: items, getRowId, height: 400, pagination: true, ...extra });

  it('a page size missing from pageSizeOptions is offered in order', () => {
    renderGrid({ pageSize: 30, pageSizeOptions: [10, 50] });
    const select = screen.getByRole('combobox', { name: 'Rows per page' }) as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.value)).toEqual(['10', '30', '50']);
    expect(select.value).toBe('30');
  });

  it('an empty grid shows an empty range', () => {
    renderGrid({ data: [] });
    expect(screen.getByRole('navigation', { name: 'Pagination' }).textContent).toContain('0–0 of 0');
  });

  it('a new page starts at its top', async () => {
    renderGrid();
    const grid = screen.getByRole('grid');
    grid.scrollTop = 120;
    await fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(grid.scrollTop).toBe(0);
  });

  it('focus on a row the new page lacks moves to its first row (the focus check runs before the old rows go)', async () => {
    const { component: ref } = renderGrid({ height: 2000 });
    const cell = screen.getAllByRole('gridcell').find((c) => c.textContent === '19')!;
    await fireEvent.mouseDown(cell);
    await fireEvent.mouseUp(cell);
    await fireEvent.keyDown(screen.getByRole('grid'), { key: 'ArrowDown' });
    await waitFor(() => expect(document.activeElement?.textContent).toBe('20'));
    flushSync(() => ref.setPagination({ pageIndex: 2 }));
    await waitFor(() => expect(document.activeElement?.textContent).toBe('50'));
  });

  it('a page change leaves focus alone when it was outside the grid', async () => {
    const { component: ref } = renderGrid();
    const cell = screen.getAllByRole('gridcell').find((c) => c.textContent === '3')!;
    await fireEvent.mouseDown(cell);
    await fireEvent.mouseUp(cell);
    const input = document.body.appendChild(document.createElement('input'));
    try {
      flushSync(() => input.focus());
      flushSync(() => ref.setPagination({ pageIndex: 1 }));
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      expect(document.activeElement).toBe(input);
    } finally {
      input.remove();
    }
  });

  it('the chevrons point back for First and Previous, and flip in right-to-left layouts', () => {
    renderGrid();
    const icons = (name: string) => Array.from(screen.getByRole('button', { name }).querySelectorAll('svg'));
    expect(icons('First page')).toHaveLength(2);
    expect(icons('First page')[0]!.getAttribute('class')).toBe('rotate-180 rtl:rotate-0');
    expect(icons('Previous page')).toHaveLength(1);
    expect(icons('Next page')[0]!.getAttribute('class')).toBe('rtl:rotate-180');
    expect(icons('Last page')).toHaveLength(2);
  });
});

describe('ref.scrollToRow (Svelte)', () => {
  it('scrolls the row at that display index to the top', async () => {
    const { component: ref } = render(DataGrid<Item>, { columns, data: items, getRowId, height: 400 });
    const grid = screen.getByRole('grid');
    const scrollTo = vi.fn();
    Object.defineProperty(grid, 'scrollTo', { configurable: true, value: scrollTo });
    // jsdom has no layout: the virtualizer clamps to scrollHeight - clientHeight.
    Object.defineProperty(grid, 'scrollHeight', { configurable: true, value: 5000 });
    Object.defineProperty(grid, 'clientHeight', { configurable: true, value: 400 });
    ref.scrollToRow(30);
    await waitFor(() => expect(scrollTo).toHaveBeenCalled());
    const top = (scrollTo.mock.calls.at(-1)![0] as ScrollToOptions).top!;
    ref.scrollToRow(40);
    await waitFor(() => expect((scrollTo.mock.calls.at(-1)![0] as ScrollToOptions).top).toBeGreaterThan(top));
  });
});
