// Twin of React's MasterDetail.test.tsx.
// React's ref is the component `render` returns and a sync `act` is `flushSync`; an async `act` waits a task too (as in
// RowGrouping.test.ts). JSX `renderDetail` panels are `createRawSnippet`s (a `setup` adds the Escape-handling input's
// listener; the portaled popup is an input `setup` appends to document.body, as Svelte portals move nodes there).
// Panels holding a nested <DataGrid> render through fixtures/DetailHost.svelte. React's `rerender(<DataGrid …/>)` is
// Testing Library Svelte's `rerender` with the changed props; `fireEvent.blur` → `fireEvent.focusOut` with the same
// relatedTarget; `fireEvent.doubleClick` → `fireEvent.dblClick`.
import { act as tlAct, createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { createRawSnippet, flushSync } from 'svelte';
import { describe, expect, test, vi } from 'vitest';
import { DataGrid, type DataGridProps, type FetchPageParams, type GridColumnDef, type GridRow } from '../../src';
import DetailHost from './fixtures/DetailHost.svelte';

interface Customer {
  id: string;
  name: string;
  orders: number;
}

const customers: Customer[] = [
  { id: 'a', name: 'Ada', orders: 2 },
  { id: 'b', name: 'Bob', orders: 0 },
  { id: 'c', name: 'Cy', orders: 5 },
];

const columns: GridColumnDef<Customer>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'orders', header: 'Orders', meta: { dataType: 'number' } },
];

const detail = createRawSnippet((row: () => GridRow<Customer>) => ({ render: () => `<p>Orders of ${row().original.name}</p>` }));

function renderGrid(props: Partial<DataGridProps<Customer>> = {}) {
  const utils = render(DataGrid<Customer>, {
    columns,
    data: customers,
    getRowId: (r: Customer) => r.id,
    height: 500,
    renderDetail: detail,
    ...props,
  });
  return { ref: utils.component, ...utils };
}

/** Renders the outer grid with a nested grid (built from `nested`) in every panel. */
function renderNested(nested: DataGridProps<Customer>) {
  return render(DetailHost<Customer>, { columns, data: customers, getRowId: (r: Customer) => r.id, height: 500, nested });
}


// React's async `act` keeps flushing until its queue is empty; Testing Library Svelte's waits one tick. Wait a task too.
const act = (fn: () => Promise<unknown>) =>
  tlAct(async () => {
    await fn();
    await new Promise((r) => setTimeout(r, 0));
  });

const rowEl = (id: string) => document.querySelector<HTMLElement>(`[role="row"][data-row-id="${id}"]`)!;
const cellEl = (rowId: string, colId: string) => rowEl(rowId).querySelector<HTMLElement>(`[role="gridcell"][data-col-id="${colId}"]`)!;
const arrow = (id: string) => within(rowEl(id)).queryByRole('button', { name: /Expand row|Collapse row/ });
const panelText = () => screen.queryAllByText(/^Orders of /).map((p) => p.textContent);
const focusCell = async (el: HTMLElement) => {
  await fireEvent.mouseDown(el);
  await fireEvent.mouseUp(el);
};
const altEnter = () => fireEvent.keyDown(screen.getByRole('grid'), { key: 'Enter', altKey: true });

describe('master-detail', () => {
  test('without renderDetail there is no expand column', () => {
    renderGrid({ renderDetail: undefined });
    expect(arrow('a')).toBeNull();
    expect(rowEl('a')).not.toHaveAttribute('aria-expanded');
  });

  test('the arrow opens and closes a panel and is aria-expanded', async () => {
    renderGrid();
    expect(rowEl('a')).not.toHaveAttribute('aria-expanded');
    expect(arrow('a')).toHaveAttribute('aria-expanded', 'false');
    await fireEvent.click(arrow('a')!);
    expect(panelText()).toEqual(['Orders of Ada']);
    expect(arrow('a')).toHaveAttribute('aria-expanded', 'true');
    await fireEvent.click(arrow('a')!);
    expect(panelText()).toEqual([]);
  });

  test('rows without a detail get no arrow and ignore the toggle hotkey', async () => {
    const { ref } = renderGrid({ hasDetail: (c) => c.orders > 0 });
    expect(arrow('b')).toBeNull();
    expect(rowEl('b')).not.toHaveAttribute('aria-expanded');
    await focusCell(cellEl('b', 'name'));
    await altEnter();
    flushSync(() => ref.setDetailExpanded('b', true));
    flushSync(() => ref.expandAll());
    expect(panelText()).toEqual(['Orders of Ada', 'Orders of Cy']);
  });

  test('onDetailExpandedChange receives the source row and the new state', async () => {
    const onDetailExpandedChange = vi.fn();
    renderGrid({ onDetailExpandedChange });
    await fireEvent.click(arrow('a')!);
    expect(onDetailExpandedChange).toHaveBeenLastCalledWith(customers[0], true);
    await fireEvent.click(arrow('a')!);
    expect(onDetailExpandedChange).toHaveBeenLastCalledWith(customers[0], false);
  });

  test('single mode closes the open panel from every entry point', async () => {
    const onDetailExpandedChange = vi.fn();
    const { ref } = renderGrid({ detailExpandMode: 'single', onDetailExpandedChange });
    await fireEvent.click(arrow('a')!);
    expect(panelText()).toEqual(['Orders of Ada']);

    await focusCell(cellEl('c', 'name'));
    onDetailExpandedChange.mockClear();
    await altEnter();
    expect(panelText()).toEqual(['Orders of Cy']);
    expect(onDetailExpandedChange.mock.calls).toEqual([
      [customers[0], false],
      [customers[2], true],
    ]);

    flushSync(() => ref.setDetailExpanded('b', true));
    expect(panelText()).toEqual(['Orders of Bob']);
    flushSync(() => ref.expandAll());
    expect(panelText()).toEqual(['Orders of Bob']);
  });

  test('ref setDetailExpanded, expandAll and collapseAll open and close panels', () => {
    const { ref } = renderGrid();
    flushSync(() => ref.setDetailExpanded('c', true));
    expect(panelText()).toEqual(['Orders of Cy']);
    flushSync(() => ref.expandAll());
    expect(panelText()).toEqual(['Orders of Ada', 'Orders of Bob', 'Orders of Cy']);
    flushSync(() => ref.collapseAll());
    expect(panelText()).toEqual([]);
    flushSync(() => ref.setDetailExpanded('zzz', true));
    expect(panelText()).toEqual([]);
  });

  test('panels stay open on the same rows when sorting and filtering', async () => {
    const { ref } = renderGrid();
    await fireEvent.click(arrow('a')!);
    flushSync(() => ref.setConfig({ sorting: [{ id: 'name', desc: true }] }));
    expect(arrow('a')).toHaveAttribute('aria-expanded', 'true');
    expect(panelText()).toEqual(['Orders of Ada']);
    flushSync(() => ref.setConfig({ columnFilters: [{ id: 'name', value: { kind: 'text', op: 'equals', value: 'Bob' } }] }));
    expect(panelText()).toEqual([]);
    flushSync(() => ref.setConfig({ columnFilters: [] }));
    expect(panelText()).toEqual(['Orders of Ada']);
  });

  test('a removed row loses its panel', async () => {
    const { rerender } = renderGrid();
    await fireEvent.click(arrow('a')!);
    await rerender({ data: customers.slice(1) });
    expect(panelText()).toEqual([]);
    await rerender({ data: customers });
    expect(panelText()).toEqual([]);
  });

  test('fetchPage rows keep their panel across a refresh', async () => {
    const fetchPage = vi.fn(async (_p: FetchPageParams) => ({ rows: customers.map((c) => ({ ...c })), totalCount: 3 }));
    const { ref } = renderGrid({ data: undefined, fetchPage });
    await waitFor(() => expect(arrow('c')).toBeTruthy());
    await fireEvent.click(arrow('c')!);
    expect(panelText()).toEqual(['Orders of Cy']);
    flushSync(() => ref.refresh());
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(panelText()).toEqual(['Orders of Cy']));
  });
});

describe('detail panel accessibility and keys', () => {
  const formDetail = createRawSnippet((row: () => GridRow<Customer>) => ({
    render: () => `<div><input aria-label="Note for ${row().original.name}" /><input aria-label="Handles Escape" /></div>`,
    setup(node) {
      node.querySelector('[aria-label="Handles Escape"]')!.addEventListener('keydown', (e) => {
        if ((e as KeyboardEvent).key === 'Escape') e.preventDefault();
      });
    },
  }));

  test('the panel is a region named "Details for row N"', async () => {
    renderGrid();
    await fireEvent.click(arrow('c')!);
    // The same number a screen reader announces for the row itself (aria-rowindex counts the header row).
    expect(rowEl('c')).toHaveAttribute('aria-rowindex', '4');
    expect(screen.getByRole('region', { name: 'Details for row 4' })).toHaveTextContent('Orders of Cy');
  });

  test('Escape in a panel returns focus to the row', async () => {
    renderGrid({ renderDetail: formDetail });
    await focusCell(cellEl('a', 'orders'));
    await altEnter();
    const note = screen.getByRole('textbox', { name: 'Note for Ada' });
    note.focus();
    await fireEvent.keyDown(note, { key: 'Escape' });
    await waitFor(() => expect(cellEl('a', 'orders')).toHaveFocus());
  });

  test('Escape already handled inside the panel stays there', async () => {
    renderGrid({ renderDetail: formDetail });
    await fireEvent.click(arrow('a')!);
    const input = screen.getByRole('textbox', { name: 'Handles Escape' });
    input.focus();
    await fireEvent.keyDown(input, { key: 'Escape' });
    await new Promise((r) => setTimeout(r, 30));
    expect(input).toHaveFocus();
  });

  test('keys inside a panel never trigger grid shortcuts', async () => {
    renderGrid({ renderDetail: formDetail });
    await focusCell(cellEl('a', 'name'));
    await altEnter();
    const note = screen.getByRole('textbox', { name: 'Note for Ada' });
    note.focus();
    await fireEvent.keyDown(note, { key: '?', shiftKey: true });
    await fireEvent.keyDown(note, { key: 'ArrowDown' });
    await fireEvent.keyDown(note, { key: 'Enter', altKey: true });
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(arrow('a')).toHaveAttribute('aria-expanded', 'true');
    expect(note).toHaveFocus();
  });

  test('typing and pasting in a panel input never edits the grid', async () => {
    const onCellsEdit = vi.fn();
    const onCellEdit = vi.fn();
    renderGrid({
      renderDetail: formDetail,
      columns: [{ accessorKey: 'name', header: 'Name', meta: { editable: true } }, columns[1] as GridColumnDef<Customer>],
      onCellEdit,
      onCellsEdit,
    });
    await focusCell(cellEl('a', 'name'));
    await altEnter();
    const note = screen.getByRole('textbox', { name: 'Note for Ada' });
    note.focus();
    await fireEvent.keyDown(note, { key: 'x' });
    await fireEvent.paste(note, { clipboardData: { getData: () => 'Pasted' } });
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.queryByRole('textbox', { name: 'Edit Name' })).toBeNull();
    expect(onCellEdit).not.toHaveBeenCalled();
    expect(onCellsEdit).not.toHaveBeenCalled();
  });

  test('clicking inside a panel does not select the row', async () => {
    const onSelectionChange = vi.fn();
    renderGrid({ renderDetail: formDetail, selectionMode: 'single', onSelectionChange });
    await fireEvent.click(arrow('a')!);
    const note = screen.getByRole('textbox', { name: 'Note for Ada' });
    await fireEvent.mouseDown(note);
    await fireEvent.click(note);
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(rowEl('a')).not.toHaveAttribute('aria-selected', 'true');
  });
});

describe('expand column keyboard', () => {
  test('the expand buttons are not tab stops, so Tab from a cell goes into its open panel', () => {
    renderGrid();
    expect(arrow('a')).toHaveAttribute('tabindex', '-1');
    expect(arrow('b')).toHaveAttribute('tabindex', '-1');
  });
});

describe('panels own their keys', () => {
  test('a key on a button in a panel keeps its default action and leaves the outer grid alone', async () => {
    const onSelectionChange = vi.fn();
    renderGrid({
      selectionMode: 'multiple',
      onSelectionChange,
      renderDetail: createRawSnippet(() => ({ render: () => '<button type="button">Panel action</button>' })),
    });
    await focusCell(cellEl('a', 'name'));
    await altEnter();
    const button = screen.getByRole('button', { name: 'Panel action' });
    button.focus();
    expect(await fireEvent.keyDown(button, { key: ' ' })).toBe(true);
    expect(await fireEvent.keyDown(button, { key: 'ArrowDown' })).toBe(true);
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  test('arrow keys in a nested grid move only the nested grid', async () => {
    renderNested({ 'aria-label': 'Nested', columns, data: customers, getRowId: (r: Customer) => `n-${r.id}`, height: 200 });
    await focusCell(cellEl('a', 'name'));
    await altEnter();
    const nested = screen.getByRole('grid', { name: 'Nested' });
    const nestedCell = nested.querySelector<HTMLElement>('[data-row-id="n-a"] [data-col-id="name"]')!;
    await focusCell(nestedCell);
    await fireEvent.keyDown(nested, { key: 'ArrowDown' });
    await waitFor(() => expect(nested.querySelector('[data-row-id="n-b"] [data-col-id="name"]')).toHaveFocus());
    // The outer grid still has row a focused.
    expect(cellEl('a', 'name')).toHaveAttribute('tabindex', '0');
  });
});

describe('review fixes', () => {
  test('a panel closes when its row stops having a detail', async () => {
    const { rerender } = renderGrid({ hasDetail: (c) => c.orders > 0 });
    await fireEvent.click(arrow('a')!);
    expect(panelText()).toEqual(['Orders of Ada']);
    const changed = customers.map((c) => (c.id === 'a' ? { ...c, orders: 0 } : c));
    await rerender({ data: changed });
    expect(panelText()).toEqual([]);
    expect(arrow('a')).toBeNull();
  });

  test('Escape from a portaled popup inside a panel stays with the popup', async () => {
    const popupDetail = createRawSnippet(() => ({
      render: () => '<div></div>',
      setup() {
        const input = document.createElement('input');
        input.setAttribute('aria-label', 'Popup search');
        document.body.appendChild(input);
        return () => input.remove();
      },
    }));
    renderGrid({ renderDetail: popupDetail });
    await focusCell(cellEl('a', 'name'));
    await altEnter();
    const popup = screen.getByRole('textbox', { name: 'Popup search' });
    popup.focus();
    const event = createEvent.keyDown(popup, { key: 'Escape' });
    await fireEvent(popup, event);
    expect(event.defaultPrevented).toBe(false);
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    expect(popup).toHaveFocus();
  });

  test('Escape on an open combobox in a panel stays with the combobox', async () => {
    const comboDetail = createRawSnippet(() => ({
      render: () => '<button type="button" aria-expanded="true" aria-haspopup="listbox">Pick</button>',
    }));
    renderGrid({ renderDetail: comboDetail });
    await focusCell(cellEl('a', 'name'));
    await altEnter();
    const combo = screen.getByRole('button', { name: 'Pick' });
    const event = createEvent.keyDown(combo, { key: 'Escape' });
    await fireEvent(combo, event);
    expect(event.defaultPrevented).toBe(false);
  });

  test('rebinding an action onto another shortcut key does not warn about a conflict', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderGrid({ hotkeys: { bindings: { help: 'Mod+E' } } });
    expect(warn.mock.calls.flat().join(' ')).not.toMatch(/already registered/);
    warn.mockRestore();
  });
});

describe('panels with server data, double-clicks and row editing', () => {
  const noteDetail = createRawSnippet(() => ({ render: () => '<input aria-label="Note" />' }));

  test('a fetchPage panel stays open after a failed refresh', async () => {
    let fail = false;
    const fetchPage = vi.fn(async (_p: FetchPageParams) => {
      if (fail) throw new Error('offline');
      return { rows: customers.map((c) => ({ ...c })), totalCount: 3 };
    });
    const { ref } = renderGrid({ data: undefined, fetchPage });
    await waitFor(() => expect(arrow('c')).toBeTruthy());
    await fireEvent.click(arrow('c')!);
    fail = true;
    flushSync(() => ref.refresh());
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    fail = false;
    flushSync(() => ref.refresh());
    await waitFor(() => expect(panelText()).toEqual(['Orders of Cy']));
  });

  test('double-clicking inside a panel does not reach onRowDoubleClick', async () => {
    const onRowDoubleClick = vi.fn();
    renderGrid({ onRowDoubleClick, renderDetail: noteDetail });
    await fireEvent.click(arrow('a')!);
    await fireEvent.dblClick(screen.getByRole('textbox', { name: 'Note' }));
    expect(onRowDoubleClick).not.toHaveBeenCalled();
    await fireEvent.dblClick(cellEl('a', 'name'));
    expect(onRowDoubleClick).toHaveBeenCalledTimes(1);
  });

  test("moving focus from a row edit into that row's panel saves the row edit", async () => {
    const editable: GridColumnDef<Customer>[] = [{ accessorKey: 'name', header: 'Name', meta: { editable: true } }, columns[1]!];
    renderGrid({ columns: editable, editMode: 'row', renderDetail: noteDetail });
    await fireEvent.click(arrow('a')!);
    await focusCell(cellEl('a', 'name'));
    await fireEvent.keyDown(screen.getByRole('grid'), { key: 'F2' });
    const editor = await screen.findByRole('textbox', { name: 'Edit Name' });
    const note = screen.getByRole('textbox', { name: 'Note' });
    await fireEvent.focusOut(editor, { relatedTarget: note });
    await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Edit Name' })).toBeNull());
  });
});

test('row editing in a grid nested in a panel keeps the row open when moving between its editors', async () => {
  const editable: GridColumnDef<Customer>[] = [
    { accessorKey: 'name', header: 'Name', meta: { editable: true } },
    { accessorKey: 'orders', header: 'Orders', meta: { dataType: 'number', editable: true } },
  ];
  renderNested({ 'aria-label': 'Nested', columns: editable, data: customers, getRowId: (r: Customer) => `n-${r.id}`, height: 200, editMode: 'row' });
  await fireEvent.click(arrow('a')!);
  const nested = screen.getByRole('grid', { name: 'Nested' });
  await focusCell(nested.querySelector<HTMLElement>('[data-row-id="n-a"] [data-col-id="name"]')!);
  await fireEvent.keyDown(nested, { key: 'F2' });
  const name = await within(nested).findByRole('textbox', { name: 'Edit Name' });
  const orders = within(nested).getByRole('textbox', { name: 'Edit Orders' });
  await fireEvent.focusOut(name, { relatedTarget: orders });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 20));
  });
  expect(within(nested).queryByRole('textbox', { name: 'Edit Name' })).not.toBeNull();
});

// A nested grid may use the outer grid's row ids (two tables keyed 1, 2, 3).
describe('a nested grid with the same row ids', () => {
  const outer = () => screen.getByRole('grid', { name: 'Data grid' });
  const outerCell = (id: string) =>
    [...outer().querySelectorAll<HTMLElement>(`[data-row-id="${id}"] [role="gridcell"][data-col-id="name"]`)].find(
      (c) => c.closest('[role="grid"]') === outer(),
    )!;

  test("never takes the outer grid's focus", async () => {
    renderNested({ 'aria-label': 'Nested', columns, data: customers, getRowId: (r: Customer) => r.id, height: 200 });
    await fireEvent.click(arrow('a')!);
    await screen.findByRole('grid', { name: 'Nested' });
    await focusCell(outerCell('a'));
    await fireEvent.keyDown(outer(), { key: 'ArrowDown' });
    await waitFor(() => expect(outerCell('b')).toHaveFocus());
  });
});

test("a panel's row number matches its row with pinned rows and pages", async () => {
  renderGrid({ pinnedTopRows: [{ id: 'p', name: 'Pinned', orders: 0 }], pagination: true, pageSize: 2 });
  await fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
  await waitFor(() => expect(rowEl('c')).not.toBeNull());
  await fireEvent.click(arrow('c')!);
  const index = rowEl('c').getAttribute('aria-rowindex');
  expect(screen.getByRole('region', { name: `Details for row ${index}` })).toBeInTheDocument();
});
