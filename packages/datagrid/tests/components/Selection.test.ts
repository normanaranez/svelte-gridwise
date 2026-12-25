// Svelte-only: React covers the checkbox column, the select-all banners and copy through the docs, e2e (grid.spec) and
// twins in later groups (RowGrouping, TreeData, ServerGrouping, CellEditing, CellMenu). These pin the column, its
// controlled checkboxes (a rejected click must not stay ticked), shift ranges, the banners and copySelection's order:
// range, then selected rows, then the focused cell.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type FetchPageParams } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const getRowId = (r: Person) => r.id;
const renderGrid = (extra: Partial<DataGridProps<Person>> = {}) =>
  render(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId, height: 400, ...extra });
const rowBox = (id: string) =>
  within(document.querySelector<HTMLElement>(`[role="row"][data-row-id="${id}"]`)!).getByRole('checkbox', { name: 'Select row' });
const allBox = () => screen.getByRole('checkbox', { name: 'Select all rows' });
const row = (id: string) => document.querySelector<HTMLElement>(`[role="row"][data-row-id="${id}"]`)!;
const cell = (id: string, col: string) => row(id).querySelector<HTMLElement>(`[role="gridcell"][data-col-id="${col}"]`)!;

let clipboard: string[] = [];
beforeEach(() => {
  clipboard = [];
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn(async (t: string) => void clipboard.push(t)) } });
});
afterEach(() => vi.restoreAllMocks());

describe('checkbox column', () => {
  it('multiple selection adds a checkbox column with select-all; none and checkboxSelection={false} add none', () => {
    const { unmount } = renderGrid({ selectionMode: 'multiple' });
    expect(document.querySelector('[role="columnheader"][data-col-id="__select__"]')).not.toBeNull();
    expect(allBox()).not.toBeChecked();
    expect(rowBox('1')).not.toBeChecked();
    unmount();
    const second = renderGrid({ selectionMode: 'none' });
    expect(screen.queryByRole('checkbox')).toBeNull();
    second.unmount();
    renderGrid({ selectionMode: 'multiple', checkboxSelection: false });
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('single selection with checkboxSelection has row boxes but no select-all', () => {
    renderGrid({ selectionMode: 'single', checkboxSelection: true });
    expect(screen.queryByRole('checkbox', { name: 'Select all rows' })).toBeNull();
    expect(rowBox('1')).toBeInTheDocument();
  });

  it('row boxes select rows; shift-click selects a range; select-all is mixed, then checked, then clears', async () => {
    const onSelectionChange = vi.fn();
    renderGrid({ selectionMode: 'multiple', onSelectionChange });
    await fireEvent.click(rowBox('2'));
    expect(rowBox('2')).toBeChecked();
    expect(row('2')).toHaveAttribute('aria-selected', 'true');
    expect(allBox()).not.toBeChecked();
    expect((allBox() as HTMLInputElement).indeterminate).toBe(true);
    await fireEvent.click(rowBox('4'), { shiftKey: true });
    expect(['1', '2', '3', '4', '5'].map((id) => (rowBox(id) as HTMLInputElement).checked)).toEqual([false, true, true, true, false]);
    expect(onSelectionChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ mode: 'some', selectedIds: expect.arrayContaining(['2', '3', '4']) }),
      expect.any(Array),
    );
    await fireEvent.click(allBox());
    expect(allBox()).toBeChecked();
    expect((allBox() as HTMLInputElement).indeterminate).toBe(false);
    expect(rowBox('5')).toBeChecked();
    await fireEvent.click(allBox());
    expect(rowBox('2')).not.toBeChecked();
    expect(allBox()).not.toBeChecked();
  });

  it('a row isRowSelectable rejects is disabled and a click on it does not leave it ticked', async () => {
    renderGrid({ selectionMode: 'multiple', isRowSelectable: (r) => r.id !== '3' });
    const box = rowBox('3');
    expect(box).toBeDisabled();
    // A disabled box ignores clicks in a browser; force the handler path that a rejected toggle takes.
    box.removeAttribute('disabled');
    await fireEvent.click(box);
    expect(box).not.toBeChecked();
  });

  it('clicking a checkbox does not also select by row click or start a cell range', async () => {
    // A row click would also fire onRowClick/onCellClick and replace the selection with that one row.
    const onRowClick = vi.fn();
    const onCellClick = vi.fn();
    renderGrid({ selectionMode: 'multiple', onRowClick, onCellClick });
    await fireEvent.mouseDown(rowBox('2'));
    await fireEvent.click(rowBox('2'));
    await fireEvent.mouseDown(rowBox('4'));
    await fireEvent.click(rowBox('4'));
    expect(rowBox('2')).toBeChecked();
    expect(rowBox('4')).toBeChecked();
    expect(onRowClick).not.toHaveBeenCalled();
    expect(onCellClick).not.toHaveBeenCalled();
    expect(document.querySelectorAll('[data-range]')).toHaveLength(0);
  });

  it('a prop change unrelated to selection does not re-run isRowSelectable for every row', async () => {
    // Per-row work stays O(1): a row box reads only the props it needs, never the whole options object.
    const isRowSelectable = vi.fn(() => true);
    const { rerender } = renderGrid({ selectionMode: 'multiple', isRowSelectable, data: makePeople(20) });
    const before = isRowSelectable.mock.calls.length;
    expect(before).toBeGreaterThan(0);
    await rerender({ copyHeaders: true });
    expect(isRowSelectable.mock.calls.length - before).toBe(0);
  });

  it('without the checkbox column a row click selects, Ctrl toggles and Shift extends', async () => {
    renderGrid({ selectionMode: 'multiple', checkboxSelection: false });
    await fireEvent.click(cell('1', 'firstName'));
    await fireEvent.click(cell('3', 'firstName'), { shiftKey: true });
    expect(['1', '2', '3', '4'].map((id) => row(id).getAttribute('aria-selected'))).toEqual(['true', 'true', 'true', 'false']);
    await fireEvent.click(cell('2', 'firstName'), { ctrlKey: true });
    expect(row('2')).toHaveAttribute('aria-selected', 'false');
  });
});

describe('select all across pages', () => {
  // Pages of 30 with distinct ids, 100 rows in all.
  const fetchPage = vi.fn(async (p: FetchPageParams<number>) => {
    const start = p.pageParam ?? 0;
    return { rows: makePeople(start + 30).slice(start), nextCursor: start + 30, totalCount: 100 };
  });

  it('selecting every loaded row offers all rows; choosing it shows the all banner, which clears', async () => {
    const onSelectionChange = vi.fn();
    const { component } = render(DataGrid<Person>, {
      columns: flatColumns,
      fetchPage,
      getRowId,
      height: 400,
      selectionMode: 'multiple',
      onSelectionChange,
    });
    await waitFor(() => expect(row('1')).toBeTruthy());
    await fireEvent.click(allBox());
    // Not by bare role: the drag contexts' live regions are `role="status"` too (inherited lesson, as React's).
    const offer = screen.getByRole('button', { name: 'Select all 100 rows' }).closest<HTMLElement>('[role="status"]')!;
    // Every loaded row is ticked (jsdom may load a second page; the count is whatever is loaded).
    const loaded = component.getSelectedRows().length;
    expect(loaded).toBeGreaterThan(0);
    expect(loaded).toBeLessThan(100);
    expect(offer).toHaveTextContent(`${loaded} selected`);
    await fireEvent.click(within(offer).getByRole('button', { name: 'Select all 100 rows' }));
    expect(component.getSelectionState()).toEqual(expect.objectContaining({ mode: 'all' }));
    expect(onSelectionChange).toHaveBeenLastCalledWith(expect.objectContaining({ mode: 'all' }), expect.any(Array));
    const all = screen.getByText('All 100 rows selected').closest<HTMLElement>('[role="status"]')!;
    await fireEvent.click(within(all).getByRole('button', { name: 'Clear selection' }));
    expect(component.getSelectionState()).toEqual(expect.objectContaining({ mode: 'some', selectedIds: [] }));
    expect(screen.queryByText('All 100 rows selected')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Select all 100 rows' })).toBeNull();
  });

  it('ref.selectAll({ acrossPages: true }) selects rows that are not loaded yet; ref.clearSelection clears it', async () => {
    const { component } = render(DataGrid<Person>, { columns: flatColumns, fetchPage, getRowId, height: 400, selectionMode: 'multiple' });
    await waitFor(() => expect(row('1')).toBeTruthy());
    flushSync(() => component.selectAll({ acrossPages: true }));
    expect(component.getSelectionState()).toEqual(expect.objectContaining({ mode: 'all' }));
    expect(rowBox('3')).toBeChecked();
    flushSync(() => component.clearSelection());
    expect(component.getSelectionState()).toEqual(expect.objectContaining({ mode: 'some', selectedIds: [] }));
    expect(rowBox('3')).not.toBeChecked();
  });
});

describe('copySelection', () => {
  it('copies a range when more than one cell is selected, with headers when copyHeaders is on', async () => {
    const { component } = renderGrid({ copyHeaders: true });
    await fireEvent.mouseDown(cell('1', 'firstName'));
    await fireEvent.mouseEnter(cell('2', 'lastName'));
    await fireEvent.mouseUp(cell('2', 'lastName'));
    const text = await component.copySelection();
    expect(text).toBe('First name\tLast name\nFirst1\tLast1\nFirst2\tLast2');
    expect(clipboard).toEqual([text]);
  });

  it('with no range it copies the selected rows in display order, leaving out the checkbox column', async () => {
    const { component } = renderGrid({ selectionMode: 'multiple' });
    await fireEvent.click(rowBox('3'));
    await fireEvent.click(rowBox('1'));
    const text = await component.copySelection();
    const lines = text.split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]!.startsWith('First1\tLast1')).toBe(true);
    expect(lines[1]!.startsWith('First3\tLast3')).toBe(true);
  });

  it('with nothing selected it copies the focused cell, and with nothing focused it copies nothing', async () => {
    const { component } = renderGrid();
    expect(await component.copySelection()).toBe('');
    expect(clipboard).toEqual([]);
    await fireEvent.mouseDown(cell('2', 'lastName'));
    await fireEvent.mouseUp(cell('2', 'lastName'));
    expect(await component.copySelection()).toBe('Last2');
  });
});

describe('cell range and click callbacks', () => {
  it('Shift+click extends the range from the focused cell', async () => {
    renderGrid();
    await fireEvent.mouseDown(cell('1', 'firstName'));
    await fireEvent.mouseUp(cell('1', 'firstName'));
    await fireEvent.mouseDown(cell('3', 'lastName'), { shiftKey: true });
    await fireEvent.mouseUp(cell('3', 'lastName'));
    expect(document.querySelectorAll('[role="gridcell"][data-range]')).toHaveLength(6);
    expect(cell('2', 'lastName')).toHaveAttribute('aria-selected', 'true');
    expect(cell('4', 'firstName')).not.toHaveAttribute('aria-selected');
  });

  it('cellSelection={false} makes a drag select no range', async () => {
    renderGrid({ cellSelection: false });
    await fireEvent.mouseDown(cell('1', 'firstName'));
    await fireEvent.mouseEnter(cell('2', 'lastName'));
    await fireEvent.mouseUp(cell('2', 'lastName'));
    expect(document.querySelectorAll('[data-range]')).toHaveLength(0);
  });

  it('onRowClick gets the row and the event; onCellClick gets the row, column, value and event', async () => {
    const onRowClick = vi.fn();
    const onCellClick = vi.fn();
    renderGrid({ onRowClick, onCellClick });
    await fireEvent.click(cell('2', 'lastName'));
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick.mock.calls[0]![0].id).toBe('2');
    expect(onRowClick.mock.calls[0]![1]).toBeInstanceOf(MouseEvent);
    expect(onCellClick).toHaveBeenCalledWith(expect.objectContaining({ columnId: 'lastName', value: 'Last2', event: expect.any(MouseEvent) }));
    expect(onCellClick.mock.calls[0]![0].row.id).toBe('2');
  });
});
