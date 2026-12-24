// Svelte-only master-detail tests, for what React's twins don't cover: the expand column surviving unrelated prop
// changes (inline props are new on every parent update; new column objects would re-create every cell), `detailHeight`,
// a panel whose snippet throws, the arrow not focusing its cell, and the ref not reporting a panel a row can't have.
import { fireEvent, render, screen } from '@testing-library/svelte';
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
