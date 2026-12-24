// Svelte-only: the grid on @tanstack/svelte-virtual (the store trap of CLAUDE.md, at grid level). React covers this in
// e2e (grid.spec); jsdom checks the window, a scroll and a data change. Real scrolling and measuring stay in e2e.
import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { DataGrid, type GridColumnDef } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const getRowId = (r: Person) => r.id;
const renderedRowIds = () => [...document.querySelectorAll<HTMLElement>('[data-row-id]')].map((r) => r.dataset.rowId);

async function scrollTo(top: number) {
  const grid = screen.getByRole('grid');
  Object.defineProperty(grid, 'scrollTop', { configurable: true, value: top });
  await fireEvent.scroll(grid);
  await tick();
}

describe('virtualization', () => {
  it('renders only a window of 10 000 rows', async () => {
    render(DataGrid<Person>, { columns: flatColumns, data: makePeople(10_000), getRowId });
    await tick();
    const ids = renderedRowIds();
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.length).toBeLessThan(60);
    expect(ids[0]).toBe('1');
    expect(screen.getByRole('grid')).toHaveAttribute('aria-rowcount', String(10_000 + 1));
  });

  it('renders the rows at the new scroll offset', async () => {
    render(DataGrid<Person>, { columns: flatColumns, data: makePeople(10_000), getRowId, rowHeight: 40 });
    await tick();
    await scrollTo(40 * 5000);
    const ids = renderedRowIds();
    expect(ids).toContain('5001');
    expect(ids).not.toContain('1');
  });

  it('shows new text when data is replaced with a new array', async () => {
    const { rerender } = render(DataGrid<Person>, { columns: flatColumns, data: makePeople(10_000), getRowId });
    await tick();
    const renamed = makePeople(10_000).map((p) => ({ ...p, firstName: `New${p.id}` }));
    await rerender({ columns: flatColumns, data: renamed, getRowId });
    expect(screen.getByText('New1')).toBeInTheDocument();
  });

  it('measures a dynamic-height row once when it mounts, not on every virtualizer update', async () => {
    // React passes the stable `measureElement` as a ref, so a row is measured on mount and then by ResizeObserver.
    // jsdom lays nothing out: give rows a real height so the window stays put, and log which elements get measured.
    const measured: Element[] = [];
    const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const isRow = this.getAttribute('role') === 'row' && this.hasAttribute('data-row-id');
      if (isRow) measured.push(this);
      return new DOMRect(0, 0, 100, isRow ? 36 : 0);
    });
    try {
      const { rerender } = render(DataGrid<Person>, { columns: flatColumns, data: makePeople(50), getRowId, dynamicRowHeight: true });
      await tick();
      const before = new Set(document.querySelectorAll('[data-row-id]'));
      expect(before.size).toBeGreaterThan(0);
      measured.length = 0;
      // A longer list changes the virtualizer's count: setOptions, then the store emits.
      await rerender({ columns: flatColumns, data: makePeople(60), getRowId, dynamicRowHeight: true });
      await tick();
      const kept = [...document.querySelectorAll('[data-row-id]')].filter((r) => before.has(r));
      expect(kept.length).toBeGreaterThan(0);
      expect(measured.filter((el) => before.has(el))).toEqual([]);
    } finally {
      rect.mockRestore();
    }
  });

  it('keeps scrolling after the grid was empty', async () => {
    // While the body is unmounted nothing subscribes to the row store; it must find the scroll element again.
    const { rerender } = render(DataGrid<Person>, { columns: flatColumns, data: [], getRowId, rowHeight: 40 });
    await tick();
    await rerender({ columns: flatColumns, data: makePeople(10_000), getRowId, rowHeight: 40 });
    await tick();
    await scrollTo(40 * 5000);
    expect(renderedRowIds()).toContain('5001');
  });

  it('renders only a window of many columns, keeping aria-colindex in the whole list', async () => {
    const many: GridColumnDef<Person>[] = Array.from({ length: 200 }, (_, i) => ({
      id: `c${i}`,
      header: `C${i}`,
      accessorFn: (r: Person) => `${r.id}-${i}`,
    }));
    render(DataGrid<Person>, { columns: many, data: makePeople(5), getRowId });
    await tick();
    const headers = screen.getAllByRole('columnheader');
    expect(headers.length).toBeGreaterThan(0);
    expect(headers.length).toBeLessThan(40);
    expect(screen.getByRole('grid')).toHaveAttribute('aria-colcount', '200');
    expect(headers[0]).toHaveAttribute('aria-colindex', '1');
  });
});
