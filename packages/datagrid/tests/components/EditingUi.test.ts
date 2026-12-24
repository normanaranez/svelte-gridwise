// Svelte-only: editor behaviour React gets from its event system and that the twins don't reach in jsdom. Svelte's
// delegated handlers, its teardown order and controlled inputs differ from React's (DECISIONS D36).
import { fireEvent, render, screen } from '@testing-library/svelte';
import { flushSync, tick } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type GridColumnDef } from '../../src';
import TwoButtonEditor from './fixtures/TwoButtonEditor.svelte';

interface Item {
  id: string;
  name: string;
  qty: number;
  done: boolean;
}
const items: Item[] = [
  { id: 'a', name: 'Ada', qty: 1, done: false },
  { id: 'b', name: 'Bob', qty: 2, done: false },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  { accessorKey: 'qty', header: 'Qty', meta: { dataType: 'number', editable: true, editor: TwoButtonEditor } },
  { accessorKey: 'done', header: 'Done', meta: { dataType: 'boolean', editable: true, validate: (v) => (v ? 'Not yet' : null) } },
];
const renderGrid = (props: Partial<DataGridProps<Item>> = {}) => {
  const utils = render(DataGrid<Item>, { columns, data: items, getRowId: (r: Item) => r.id, height: 400, ...props });
  return { ref: utils.component, ...utils };
};
const cellEl = (rowId: string, colId: string) =>
  document.querySelector<HTMLElement>(`[data-row-id="${rowId}"] [role="gridcell"][data-col-id="${colId}"]`)!;
const grid = () => screen.getByRole('grid');
async function focus(rowId: string, colId: string) {
  await fireEvent.mouseDown(cellEl(rowId, colId));
  await fireEvent.mouseUp(cellEl(rowId, colId));
}

describe('editor', () => {
  it('a blur fired while the editor is removed does not commit', async () => {
    const onCellEdit = vi.fn();
    const { ref } = renderGrid({ onCellEdit });
    await focus('a', 'name');
    await fireEvent.keyDown(grid(), { key: 'Enter' });
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    await fireEvent.input(input, { target: { value: 'Half' } });
    // Chrome blurs the focused input as the hidden column takes it away; React never sees that blur.
    void fireEvent.focusOut(input);
    flushSync(() => ref.setConfig({ columnVisibility: { name: false } }));
    await tick();
    await Promise.resolve();
    expect(onCellEdit).not.toHaveBeenCalled();
  });

  it('keys inside a custom editor do not move the grid', async () => {
    renderGrid();
    await focus('a', 'qty');
    await fireEvent.keyDown(grid(), { key: 'F2' });
    const minus = await screen.findByRole('button', { name: 'Edit Qty' });
    // As in React, the editor focuses inputs and [tabindex] elements, not a bare button: the user tabbed into it.
    minus.focus();
    await fireEvent.keyDown(minus, { key: 'ArrowDown' });
    await new Promise((r) => requestAnimationFrame(r));
    expect(cellEl('a', 'qty')).toHaveAttribute('data-focused');
    expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument();
  });

  it('moving focus between controls of one editor keeps it open', async () => {
    const onCellEdit = vi.fn();
    renderGrid({ onCellEdit });
    await focus('a', 'qty');
    await fireEvent.keyDown(grid(), { key: 'F2' });
    const minus = await screen.findByRole('button', { name: 'Edit Qty' });
    const more = screen.getByRole('button', { name: 'More' });
    await fireEvent.focusOut(minus, { relatedTarget: more });
    await tick();
    expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument();
    expect(onCellEdit).not.toHaveBeenCalled();
  });

  it('typing a character puts the caret after it instead of selecting it', async () => {
    renderGrid();
    await focus('a', 'name');
    await fireEvent.keyDown(grid(), { key: 'X' });
    const input = await screen.findByRole<HTMLInputElement>('textbox', { name: 'Edit Name' });
    expect(input).toHaveValue('X');
    expect([input.selectionStart, input.selectionEnd]).toEqual([1, 1]);
  });

  it('Enter selects the current value', async () => {
    renderGrid();
    await focus('a', 'name');
    await fireEvent.keyDown(grid(), { key: 'Enter' });
    const input = await screen.findByRole<HTMLInputElement>('textbox', { name: 'Edit Name' });
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 3]);
  });

  it('a checkbox click the grid rejects leaves the box as the value says', async () => {
    renderGrid();
    const box = cellEl('a', 'done').querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    await fireEvent.click(box);
    await tick();
    await Promise.resolve();
    expect(box.checked).toBe(false);
  });

  it('double-clicking the cell of an open editor keeps the draft', async () => {
    renderGrid();
    await focus('a', 'name');
    await fireEvent.keyDown(grid(), { key: 'Enter' });
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    await fireEvent.input(input, { target: { value: 'Draft' } });
    await fireEvent.dblClick(cellEl('a', 'name'));
    expect(screen.getByRole('textbox', { name: 'Edit Name' })).toHaveValue('Draft');
  });

  it('pressing the mouse inside an open editor does not start a range or move focus', async () => {
    renderGrid();
    await focus('a', 'name');
    await fireEvent.keyDown(grid(), { key: 'Enter' });
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    await fireEvent.mouseDown(input);
    await fireEvent.mouseEnter(cellEl('b', 'name'));
    await fireEvent.mouseUp(input);
    expect(cellEl('b', 'name')).not.toHaveAttribute('data-range');
    expect(screen.getByRole('textbox', { name: 'Edit Name' })).toBeInTheDocument();
  });
});

describe('class slots', () => {
  it('classNames.editor goes on the built-in editor and classNames.fillHandle on the handle', async () => {
    renderGrid({ fillHandle: true, classNames: { editor: 'my-editor', fillHandle: 'my-handle' } });
    await focus('a', 'name');
    expect(document.querySelector('[data-dg-fill-handle]')).toHaveClass('my-handle');
    await fireEvent.keyDown(grid(), { key: 'Enter' });
    expect(await screen.findByRole('textbox', { name: 'Edit Name' })).toHaveClass('dg-editor', 'my-editor');
  });
});
