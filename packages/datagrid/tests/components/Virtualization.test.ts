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
