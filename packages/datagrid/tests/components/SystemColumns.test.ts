// Svelte-only: React builds its built-in columns as drag grip, detail expand, checkbox (DataGrid.tsx systemColumns);
// the Phase 7 audit found the port had them reversed with no test pinning the order.
import { render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { expect, test } from 'vitest';
import { DataGrid, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
}

const data: Item[] = [
  { id: 'a', name: 'Ada' },
  { id: 'b', name: 'Bob' },
];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
const detail = createRawSnippet(() => ({ render: () => '<div>detail</div>' }));

function kind(cell: Element): string {
  if (cell.querySelector('[data-dg-drag-handle]')) return 'drag';
  if (cell.querySelector('[aria-expanded]')) return 'expand';
  if (cell.querySelector('input[type="checkbox"]')) return 'select';
  return cell.textContent?.trim() ?? '';
}

test('built-in columns come in React\'s order: drag grip, detail expand, checkbox, then the data columns', () => {
  render(DataGrid<Item>, {
    columns,
    data,
    getRowId: (r: Item) => r.id,
    rowDrag: true,
    selectionMode: 'multiple',
    checkboxSelection: true,
    renderDetail: detail,
  });
  const row = screen.getAllByRole('row').find((r) => r.getAttribute('data-row-id') === 'a')!;
  const cells = [...row.querySelectorAll('[role="gridcell"]')];
  expect(cells.map(kind)).toEqual(['drag', 'expand', 'select', 'Ada']);
});
