// Twin of React's DataGrid.test.tsx.
import { render, screen, within } from '@testing-library/svelte';
import { DataGrid } from '../../src';
import { flatColumns, groupedColumns, makePeople, type Person } from '../fixtures';

const getRowId = (r: Person) => r.id;

describe('DataGrid', () => {
  it('renders headers and rows from client data', () => {
    render(DataGrid<Person>, { columns: flatColumns, data: makePeople(50), getRowId });
    const grid = screen.getByRole('grid');
    expect(within(grid).getByRole('columnheader', { name: /First name/ })).toBeInTheDocument();
    expect(within(grid).getByText('First1')).toBeInTheDocument();
    expect(grid).toHaveAttribute('aria-colcount', '4');
  });

  it('renders grouped headers on two rows', () => {
    render(DataGrid<Person>, { columns: groupedColumns, data: makePeople(5), getRowId });
    expect(screen.getByRole('columnheader', { name: /^Name/ })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Details/ })).toBeInTheDocument();
    expect(screen.getAllByRole('row').filter((r) => r.getAttribute('aria-rowindex') === '1')).toHaveLength(1);
  });

  it('a column outside any header group spans every header row, so its label is centred', () => {
    render(DataGrid<Person>, { columns: groupedColumns, data: makePeople(5), getRowId });
    const rowHeight = parseFloat(screen.getAllByRole('row')[0]!.style.height);
    const joined = screen.getByRole('columnheader', { name: /^Joined/ });
    expect(joined.style.height).toBe(`${rowHeight * 2}px`);
    expect(joined.style.marginTop).toBe(`${-rowHeight}px`);
    // A grouped column keeps its own row.
    const age = screen.getByRole('columnheader', { name: /^Age/ });
    expect(age.style.height).toBe('');
    expect(age.style.marginTop).toBe('');
  });

  describe('width', () => {
    const root = () => screen.getByRole('grid').closest('.dg-root') as HTMLElement;

    it('fills its container by default, border included', () => {
      render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId });
      expect(root().style.width).toBe('100%');
      // The root has a border: with content-box sizing, 100% would be 2px wider than its container.
      expect(root().style.boxSizing).toBe('border-box');
    });

    it('takes a number as pixels and a string as any CSS length', async () => {
      const { rerender } = render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId, width: 640 });
      expect(root().style.width).toBe('640px');
      await rerender({ columns: flatColumns, data: makePeople(3), getRowId, width: '60rem' });
      expect(root().style.width).toBe('60rem');
    });
  });
});
