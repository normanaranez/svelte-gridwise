// Twin of React's DataGridBehaviour.test.tsx. The blocks land with their feature groups (Phase 4): alignment, the
// CellErrorBoundary and RTL with group 1; the header menu alignment tests and header popovers with group 5 (menus);
// sorting from the header with group 2; global search with group 3 (FEATURE_PARITY §9).
import { render, screen, within } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { DataGrid, renderSnippet, type GridColumnDef } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';
import BoundaryHost from './fixtures/BoundaryHost.svelte';

/* --------------------------------- helpers -------------------------------- */

const headerOf = (id: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`);
  if (!el) throw new Error(`no header for ${id}`);
  return el;
};

const justifyOf = (el: Element | null | undefined): string | undefined => el?.className.match(/justify-(start|center|end)/)?.[1];

/** Alignment of the header label (its content wrapper). */
const headerAlign = (id: string) => justifyOf(headerOf(id).querySelector(':scope > div'));

/** Alignments of every rendered body cell of a column (deduplicated). */
const cellAligns = (id: string) => {
  const cells = Array.from(document.querySelectorAll(`[role="gridcell"][data-col-id="${id}"]`));
  expect(cells.length).toBeGreaterThan(0);
  return [...new Set(cells.map(justifyOf))];
};

const getRowId = (r: Person) => r.id;

/* -------------------------------- alignment ------------------------------- */

describe('alignment independence', () => {
  it('defaults: numbers right (header follows), text left', () => {
    render(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId });
    expect(headerAlign('age')).toBe('end');
    expect(cellAligns('age')).toEqual(['end']);
    expect(headerAlign('firstName')).toBe('start');
    expect(cellAligns('firstName')).toEqual(['start']);
  });

  it('a header alignment in config does not change the cells, and vice versa', () => {
    render(DataGrid<Person>, {
      columns: flatColumns,
      data: makePeople(5),
      getRowId,
      initialConfig: { alignment: { firstName: { headerAlign: 'right' }, lastName: { align: 'center' } } },
    });
    expect(headerAlign('firstName')).toBe('end');
    expect(cellAligns('firstName')).toEqual(['start']);
    expect(cellAligns('lastName')).toEqual(['center']);
    expect(headerAlign('lastName')).toBe('start');
  });

  it('meta.headerAlign and meta.align are independent', () => {
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: 'firstName', header: 'First name', meta: { align: 'right', headerAlign: 'center' } },
    ];
    render(DataGrid<Person>, { columns, data: makePeople(3), getRowId });
    expect(headerAlign('firstName')).toBe('center');
    expect(cellAligns('firstName')).toEqual(['end']);
  });
});

/* ---------------------------- CellErrorBoundary ---------------------------- */

describe('CellErrorBoundary', () => {
  it('renders the fallback for a throwing cell while the rest of the grid renders', () => {
    const onRenderError = vi.fn<(e: unknown, info: { rowId: string; columnId: string }) => void>();
    const bold = createRawSnippet((value: () => string) => ({ render: () => `<b>${value()}</b>` }));
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: 'firstName', header: 'First name' },
      {
        accessorKey: 'city',
        header: 'City',
        cell: (ctx) => {
          if (ctx.row.original.id === '2') throw new Error('bad cell');
          return renderSnippet(bold, String(ctx.getValue()));
        },
      },
    ];
    render(DataGrid<Person>, { columns, data: makePeople(4), getRowId, onRenderError });

    const grid = screen.getByRole('grid');
    expect(within(grid).getAllByRole('img', { name: 'Error' })).toHaveLength(1);
    const badRow = grid.querySelector('[data-row-id="2"]') as HTMLElement;
    expect(within(badRow).getByRole('img', { name: 'Error' })).toBeInTheDocument();
    expect(within(badRow).getByText('First2')).toBeInTheDocument();
    // Every other row and cell still renders.
    expect(within(grid).getByText('First1')).toBeInTheDocument();
    expect(within(grid).getByText('Paris')).toBeInTheDocument();
    expect(within(grid).getByText('Tokyo')).toBeInTheDocument();
    expect(within(grid).getByText('Lima')).toBeInTheDocument();
    expect(onRenderError).toHaveBeenCalledWith(expect.any(Error), { rowId: '2', columnId: 'city' });
  });

  it('retries rendering when resetKey changes', async () => {
    const { rerender } = render(BoundaryHost, { fail: true, resetKey: 1 });
    expect(screen.getByText('fallback')).toBeInTheDocument();
    await rerender({ fail: false, resetKey: 1 });
    expect(screen.getByText('fallback')).toBeInTheDocument();
    await rerender({ fail: false, resetKey: 2 });
    expect(screen.getByText('ok')).toBeInTheDocument();
  });

  it('catches non-Error throws (e.g. a thrown null)', () => {
    render(BoundaryHost, { fail: true, throwNull: true });
    expect(screen.getByText('fallback')).toBeInTheDocument();
  });
});

/* ----------------------------------- RTL ---------------------------------- */

describe('RTL', () => {
  it('sets dir="rtl" on the grid root', () => {
    render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId, dir: 'rtl' });
    const root = screen.getByRole('grid').closest('.dg-root');
    expect(root).toHaveAttribute('dir', 'rtl');
    expect(screen.getByText('First1')).toBeInTheDocument();
  });

  it('leaves dir unset by default and sets ltr when asked', () => {
    const { unmount } = render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId });
    expect(screen.getByRole('grid').closest('.dg-root')).not.toHaveAttribute('dir');
    unmount();
    render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId, dir: 'ltr' });
    expect(screen.getByRole('grid').closest('.dg-root')).toHaveAttribute('dir', 'ltr');
  });

  it('uses logical alignment classes, so "left" means start in RTL', () => {
    render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId, dir: 'rtl' });
    const content = document.querySelector('[role="gridcell"][data-col-id="firstName"] .dg-cell-content');
    expect(content?.className).toContain('text-start');
  });
});
