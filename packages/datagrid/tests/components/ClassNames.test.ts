// Twin of React's ClassNames.test.tsx. 'classNames.menu styles the grid menus' lands with the column menu (Phase 4
// group 5).
import { render } from '@testing-library/svelte';
import { expect, test } from 'vitest';
import { DataGrid, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
}
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];

test('classNames.filterCell styles each floating filter cell (filterRow still works until 1.0)', () => {
  const { unmount } = render(DataGrid<Item>, {
    columns,
    data: [{ id: 'a', name: 'Ada' }],
    getRowId: (r: Item) => r.id,
    height: 300,
    floatingFilters: true,
    classNames: { filterCell: 'my-filter' },
  });
  expect(document.querySelector('.my-filter')).not.toBeNull();
  unmount();
});
