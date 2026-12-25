// Svelte-only: header and cell menu behaviour React checks only in its e2e specs (header-menu, cell-menu) or not at
// all: menu keys, opening a header menu by right-click and Shift+F10, getContextMenuItems for headers, and the
// ContextMenu key on a focused cell.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  age: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', age: 30 },
  { id: 'b', name: 'Bob', age: 40 },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number', pinnable: false, resizable: false, hideable: false } },
];
const renderGrid = (extra: Partial<DataGridProps<Item>> = {}) =>
  render(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 400, ...extra });
const header = (label: string) => screen.getAllByRole('columnheader').find((h) => h.textContent?.trim().startsWith(label))!;
const menuItems = () => Array.from(screen.getByRole('menu').querySelectorAll<HTMLElement>('[role^="menuitem"]'));
const names = () => menuItems().map((b) => b.textContent);

describe('header menu', () => {
  it('right-clicking a header opens its menu', async () => {
    renderGrid();
    await fireEvent.contextMenu(header('Name'));
    expect(screen.getByRole('menu', { name: 'Name column menu' })).toBeInTheDocument();
  });

  it('Shift+F10 and the ContextMenu key on a header open its menu', async () => {
    renderGrid();
    await fireEvent.keyDown(header('Name'), { key: 'F10', shiftKey: true });
    expect(screen.getByRole('menu', { name: 'Name column menu' })).toBeInTheDocument();
    await fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    await fireEvent.keyDown(header('Age'), { key: 'ContextMenu' });
    expect(screen.getByRole('menu', { name: 'Age column menu' })).toBeInTheDocument();
  });

  it('the menu button shows the menu state and toggles it', async () => {
    renderGrid();
    const button = screen.getByRole('button', { name: 'Name column menu' });
    expect(button).toHaveAttribute('aria-haspopup', 'menu');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    await fireEvent.click(button);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('meta flags leave out the pin, size and hide items, and checked items say so', async () => {
    renderGrid({ initialConfig: { sorting: [{ id: 'age', desc: false }] } });
    await fireEvent.click(screen.getByRole('button', { name: 'Age column menu' }));
    expect(names()).not.toContain('Pin left');
    expect(names()).not.toContain('Autosize this column');
    expect(names()).not.toContain('Hide column');
    expect(within(screen.getByRole('menu')).getByRole('menuitemcheckbox', { name: 'Sort ascending' })).toHaveAttribute('aria-checked', 'true');
    expect(within(screen.getByRole('menu')).getByRole('menuitemcheckbox', { name: 'Sort descending' })).toHaveAttribute('aria-checked', 'false');
  });

  it('arrow keys, Home and End move between enabled items and wrap', async () => {
    renderGrid();
    await fireEvent.click(screen.getByRole('button', { name: 'Name column menu' }));
    const items = menuItems().filter((b) => b.getAttribute('aria-disabled') !== 'true');
    const first = items[0]!;
    const last = items[items.length - 1]!;
    await waitFor(() => expect(document.activeElement).toBe(first));
    await fireEvent.keyDown(first, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(last);
    await fireEvent.keyDown(last, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(first);
    await fireEvent.keyDown(first, { key: 'End' });
    expect(document.activeElement).toBe(last);
    await fireEvent.keyDown(last, { key: 'Home' });
    expect(document.activeElement).toBe(first);
    // "Clear sort" is disabled while unsorted: the arrows skip it.
    await fireEvent.keyDown(first, { key: 'ArrowDown' });
    await fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement?.textContent).toMatch(/^Filter/);
  });

  it('items show their shortcut, and none while hotkeys are off', async () => {
    const first = renderGrid();
    await fireEvent.click(screen.getByRole('button', { name: 'Name column menu' }));
    const filter = within(screen.getByRole('menu')).getByRole('menuitem', { name: /^Filter/ });
    expect(filter.querySelector('kbd')?.textContent).toBe('Alt+↓');
    first.unmount();
    renderGrid({ hotkeys: { enabled: false } });
    await fireEvent.click(screen.getByRole('button', { name: 'Name column menu' }));
    expect(screen.getByRole('menu').querySelector('kbd')).toBeNull();
  });

  it('getContextMenuItems receives kind header with the default items and can replace them', async () => {
    const onSelect = vi.fn();
    const getContextMenuItems = vi.fn((p: Parameters<NonNullable<DataGridProps<Item>['getContextMenuItems']>>[0]) =>
      p.kind === 'header' ? [...p.defaultItems.filter((i) => i.id === 'sortAsc'), { id: 'mine', label: 'Mine', onSelect }] : p.defaultItems,
    );
    renderGrid({ getContextMenuItems });
    await fireEvent.click(screen.getByRole('button', { name: 'Name column menu' }));
    const params = getContextMenuItems.mock.calls.at(-1)![0];
    expect(params).toMatchObject({ kind: 'header', columnId: 'name' });
    expect(params.defaultItems.map((i) => i.id)).toContain('resetAll');
    expect(names()).toEqual(['Sort ascending', 'Mine']);
    // A default item keeps its check state (merged back by id).
    expect(within(screen.getByRole('menu')).getByRole('menuitemcheckbox', { name: 'Sort ascending' })).toBeInTheDocument();
    await fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Mine' }));
    expect(onSelect).toHaveBeenCalled();
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

describe('cell menu keys and focus', () => {
  const cell = (rowId: string, colId: string) =>
    document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;

  it('right-clicking a cell outside a range makes it the focused cell', async () => {
    renderGrid({ cellContextMenu: true });
    await fireEvent.contextMenu(cell('b', 'age'));
    await waitFor(() => expect(cell('b', 'age')).toHaveAttribute('tabindex', '0'));
    expect(screen.getByRole('menu', { name: 'Age: 40' })).toBeInTheDocument();
  });

  it('the ContextMenu key opens the menu on the focused cell, and Escape returns focus to it', async () => {
    renderGrid({ cellContextMenu: true });
    await fireEvent.mouseDown(cell('a', 'name'));
    await fireEvent.mouseUp(cell('a', 'name'));
    await fireEvent.keyDown(screen.getByRole('grid'), { key: 'ContextMenu' });
    expect(screen.getByRole('menu', { name: 'Name: Ada' })).toBeInTheDocument();
    await fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(cell('a', 'name')));
  });

  it('Shift+F10 opens the menu on the focused cell too', async () => {
    renderGrid({ cellContextMenu: true });
    await fireEvent.mouseDown(cell('b', 'age'));
    await fireEvent.mouseUp(cell('b', 'age'));
    await fireEvent.keyDown(screen.getByRole('grid'), { key: 'F10', shiftKey: true });
    expect(screen.getByRole('menu', { name: 'Age: 40' })).toBeInTheDocument();
  });

  it('the ContextMenu key in a control inside the grid (a floating filter) opens no cell menu', async () => {
    renderGrid({ cellContextMenu: true, floatingFilters: true });
    await fireEvent.mouseDown(cell('a', 'name'));
    await fireEvent.mouseUp(cell('a', 'name'));
    const input = screen.getAllByRole('textbox').find((i) => i.closest('[role="grid"]'))!;
    await fireEvent.keyDown(input, { key: 'ContextMenu' });
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('without cellContextMenu the keys open nothing', async () => {
    renderGrid();
    await fireEvent.mouseDown(cell('a', 'name'));
    await fireEvent.mouseUp(cell('a', 'name'));
    await fireEvent.keyDown(screen.getByRole('grid'), { key: 'F10', shiftKey: true });
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

// Phase 7 audit (S2, FEATURE_PARITY §7 "Header menu" and "Portals"): React's `HeaderMenu.tsx` items that only show with
// grouping or tree data, and the menus' place in the grid's portal element.
describe('header menu items that depend on the grid', () => {
  it('with the group panel, "Group by this column" groups by the column and then reads "Ungroup"', async () => {
    const onConfigChange = vi.fn();
    renderGrid({ showGroupPanel: true, onConfigChange });
    await fireEvent.click(screen.getByRole('button', { name: 'Name column menu' }));
    await fireEvent.click(screen.getByRole('menuitem', { name: 'Group by this column' }));
    expect(onConfigChange).toHaveBeenLastCalledWith(expect.objectContaining({ grouping: ['name'] }), expect.anything());
    await fireEvent.click(screen.getByRole('button', { name: 'Name column menu' }));
    await fireEvent.click(screen.getByRole('menuitem', { name: 'Ungroup' }));
    expect(onConfigChange).toHaveBeenLastCalledWith(expect.objectContaining({ grouping: [] }), expect.anything());
  });

  it('without the group panel there is no "Group by" item', async () => {
    renderGrid();
    await fireEvent.click(screen.getByRole('button', { name: 'Name column menu' }));
    expect(names()).not.toContain('Group by this column');
  });

  it("the tree column's menu has Expand all and Collapse all, which open and close the tree", async () => {
    interface Node {
      id: string;
      path: string[];
    }
    const nodes: Node[] = [
      { id: 'cv', path: ['Documents', 'cv.pdf'] },
      { id: 'cat', path: ['Pictures', 'cat.png'] },
    ];
    render(DataGrid<Node>, {
      columns: [{ id: 'id', accessorFn: (r: Node) => r.id, header: 'Id' }],
      data: nodes,
      getRowId: (r: Node) => r.id,
      height: 400,
      treeData: { getDataPath: (r: Node) => r.path },
    });
    const leafRows = () => document.querySelectorAll('[role="row"][data-row-id="cv"], [role="row"][data-row-id="cat"]').length;
    expect(leafRows()).toBe(0);
    await fireEvent.click(within(document.querySelector<HTMLElement>('[role="columnheader"][data-col-id="dg-tree"]')!).getByRole('button', { name: /column menu/ }));
    await fireEvent.click(screen.getByRole('menuitem', { name: 'Expand all' }));
    expect(leafRows()).toBe(2);
    await fireEvent.click(within(document.querySelector<HTMLElement>('[role="columnheader"][data-col-id="dg-tree"]')!).getByRole('button', { name: /column menu/ }));
    await fireEvent.click(screen.getByRole('menuitem', { name: 'Collapse all' }));
    expect(leafRows()).toBe(0);
    // Only the tree column has them.
    await fireEvent.click(within(document.querySelector<HTMLElement>('[role="columnheader"][data-col-id="id"]')!).getByRole('button', { name: /column menu/ }));
    expect(names()).not.toContain('Expand all');
  });
});

describe('menus render in the grid portal', () => {
  it("the header menu and the cell menu open inside the grid root's portal element, after the grid's own content", async () => {
    renderGrid({ cellContextMenu: true });
    const root = document.querySelector<HTMLElement>('.dg-root')!;
    await fireEvent.click(screen.getByRole('button', { name: 'Name column menu' }));
    const headerMenu = screen.getByRole('menu');
    expect(root.contains(headerMenu)).toBe(true);
    // Not inside the header it belongs to (it would be clipped there), but in the portal element.
    expect(header('Name').contains(headerMenu)).toBe(false);
    // The root's child holding it is the portal element: it holds no grid content.
    const holder = [...root.children].find((c) => c.contains(headerMenu))!;
    expect(holder.querySelector('[role="columnheader"], [role="row"]')).toBeNull();
    await fireEvent.keyDown(headerMenu, { key: 'Escape' });
    const cell = document.querySelector<HTMLElement>('[role="gridcell"][data-col-id="name"]')!;
    await fireEvent.contextMenu(cell);
    const cellMenu = screen.getByRole('menu');
    expect(root.contains(cellMenu)).toBe(true);
    expect(cell.closest('[role="row"]')!.contains(cellMenu)).toBe(false);
    expect([...root.children].find((c) => c.contains(cellMenu))).toBe(holder);
  });
});
