// Svelte-only: what an app's getContextMenuItems may do. React calls it while rendering, where a state write only
// warns and duplicate keys only warn; both menus must still open here.
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
}
const data: Item[] = [{ id: 'a', name: 'Ada' }];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
const renderGrid = (extra: Partial<DataGridProps<Item>> = {}) =>
  render(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 300, cellContextMenu: true, ...extra });
const cell = () => document.querySelector<HTMLElement>('[data-row-id="a"] [role="gridcell"][data-col-id="name"]')!;

describe('getContextMenuItems callbacks', () => {
  it('may write the app’s own state, and the header and cell menus still open', async () => {
    let last = $state<string | null>(null);
    renderGrid({
      getContextMenuItems: (p) => {
        last = `${p.kind}:${p.columnId}`;
        return p.defaultItems;
      },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Name column menu' }));
    expect(screen.getByRole('menu', { name: 'Name column menu' })).toBeInTheDocument();
    expect(last).toBe('header:name');
    await fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await fireEvent.contextMenu(cell());
    expect(screen.getByRole('menu', { name: 'Name: Ada' })).toBeInTheDocument();
    expect(last).toBe('cell:name');
  });

  it('items with the same id both render', async () => {
    const onSelect = vi.fn();
    renderGrid({
      getContextMenuItems: (p) => [...p.defaultItems.filter((i) => i.id === 'copy'), { id: 'copy', label: 'Copy as JSON', onSelect }],
    });
    await fireEvent.contextMenu(cell());
    const names = Array.from(screen.getByRole('menu').querySelectorAll('[role^="menuitem"]')).map((b) => b.textContent);
    expect(names).toEqual(['Copy', 'Copy as JSON']);
  });
});
