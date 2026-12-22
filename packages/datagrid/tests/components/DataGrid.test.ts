import { render, screen, within } from '@testing-library/svelte';
import { DataGrid } from '../../src/index';

type Person = { id: string; name: string; age: number };
const people: Person[] = [
  { id: 'a', name: 'Ada', age: 36 },
  { id: 'b', name: 'Grace', age: 45 },
];

describe('DataGrid (phase 1 placeholder)', () => {
  it('renders a grid with the column headers and one row per item', () => {
    render(DataGrid<Person>, {
      columns: [
        { accessorKey: 'name', header: 'Name' },
        { accessorKey: 'age', header: 'Age' },
      ],
      data: people,
      getRowId: (r: Person) => r.id,
    });
    const grid = screen.getByRole('grid');
    expect(within(grid).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Name', 'Age']);
    const rows = within(grid).getAllByRole('row').filter((r) => r.hasAttribute('data-row-id'));
    expect(rows.map((r) => r.getAttribute('data-row-id'))).toEqual(['a', 'b']);
    expect(rows[1]).toHaveTextContent('Grace45');
  });
});
