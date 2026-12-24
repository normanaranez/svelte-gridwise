// Twin of React's EditingDataModes.test.tsx.
// React's ref is the component `render` returns and a sync `act` is `flushSync`. Input `fireEvent.change` →
// `fireEvent.input`. React's `rerender` with new JSX is Testing Library Svelte's `rerender` with the changed props.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { describe, expect, test, vi } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type FetchPageParams, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  dept: string;
  size: number;
  path: string[];
}

const items: Item[] = [
  { id: 'a', name: 'Ada', dept: 'Sales', size: 10, path: ['Docs', 'a'] },
  { id: 'b', name: 'Bob', dept: 'Sales', size: 30, path: ['Docs', 'b'] },
  { id: 'c', name: 'Cy', dept: 'Sales', size: 5, path: ['Pics', 'c'] },
  { id: 'd', name: 'Di', dept: 'Tech', size: 7, path: ['Pics', 'd'] },
];

const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  { accessorKey: 'dept', header: 'Department', meta: { editable: true } },
  { accessorKey: 'size', header: 'Size', meta: { dataType: 'number', editable: true, aggregation: 'sum' } },
];

type Ref = Pick<DataGridRef<Item>, 'stopEditing' | 'refresh' | 'expandAll'>;

function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const utils = render(DataGrid<Item>, { columns, getRowId: (r: Item) => r.id, height: 400, ...props });
  // stopEditing/expandAll are DataGridRef members their feature groups add to the component's exports.
  const ref = utils.component as typeof utils.component & Ref;
  return { ref, ...utils };
}

const gridEl = () => screen.queryByRole('grid') ?? screen.getByRole('treegrid');
const cellEl = (rowId: string, colId: string) =>
  document.querySelector<HTMLElement>(`[data-row-id=${JSON.stringify(rowId)}] [role="gridcell"][data-col-id="${colId}"]`);
const rowIds = () => [...document.querySelectorAll<HTMLElement>('[role="row"][data-row-id]')].map((r) => r.dataset.rowId);
const focusCell = async (el: HTMLElement) => {
  await fireEvent.mouseDown(el);
  await fireEvent.mouseUp(el);
};

/** Opens the editor on a cell, types the text and commits with `ref.stopEditing()` (no Enter move). */
async function edit(ref: Ref, rowId: string, colId: string, text: string) {
  await focusCell(cellEl(rowId, colId)!);
  await fireEvent.keyDown(gridEl(), { key: 'F2' });
  const input = await screen.findByRole('textbox', { name: /^Edit/ });
  await fireEvent.input(input, { target: { value: text } });
  flushSync(() => ref.stopEditing());
  await waitFor(() => expect(screen.queryByRole('textbox', { name: /^Edit/ })).not.toBeInTheDocument());
}

async function flush() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe('editing across data modes', () => {
  test('fetchPage rows edit in place and keep their position until refresh', async () => {
    const server = items.map((i) => ({ ...i }));
    const fetchPage = vi.fn(async (_p: FetchPageParams) => ({ rows: server.map((r) => ({ ...r })), totalCount: server.length }));
    const { ref } = renderGrid({ fetchPage, initialConfig: { sorting: [{ id: 'name', desc: false }] } });
    await waitFor(() => expect(cellEl('b', 'name')).toBeTruthy());
    await edit(ref, 'b', 'name', 'Zed');
    expect(cellEl('b', 'name')).toHaveTextContent('Zed');
    // Server sorting: the row stays where the server put it.
    expect(rowIds()).toEqual(['a', 'b', 'c', 'd']);
  });

  test('refresh drops entries whose source changed', async () => {
    const server = items.map((i) => ({ ...i }));
    const fetchPage = vi.fn(async (_p: FetchPageParams) => ({ rows: server.map((r) => ({ ...r })), totalCount: server.length }));
    const { ref } = renderGrid({ fetchPage });
    await waitFor(() => expect(cellEl('b', 'name')).toBeTruthy());
    await edit(ref, 'b', 'name', 'Zed');
    (server[1] as Item).name = 'Bobby';
    flushSync(() => ref.refresh());
    await waitFor(() => expect(cellEl('b', 'name')).toHaveTextContent('Bobby'));
  });

  test('tree data rows are editable and auto-created parents are not; parent aggregates update', async () => {
    const { ref } = renderGrid({ data: items, treeData: { getDataPath: (r) => r.path } });
    flushSync(() => ref.expandAll());
    await waitFor(() => expect(cellEl('a', 'size')).toBeTruthy());
    const docs = document.querySelector<HTMLElement>('[role="row"][aria-level="1"]')!;
    const docsSize = docs.querySelector<HTMLElement>('[data-col-id="size"]')!;
    expect(docsSize).toHaveTextContent('40');
    await focusCell(docsSize);
    await fireEvent.keyDown(gridEl(), { key: 'F2' });
    await flush();
    expect(screen.queryByRole('textbox', { name: /^Edit/ })).not.toBeInTheDocument();
    await edit(ref, 'a', 'size', '20');
    await waitFor(() => expect(document.querySelector('[role="row"][aria-level="1"] [data-col-id="size"]')).toHaveTextContent('50'));
  });

  test('editing the grouped-by column moves the row to its new group and focus follows it', async () => {
    const { ref } = renderGrid({ data: items, showGroupPanel: true, initialConfig: { grouping: ['dept'] } });
    for (const group of ['dept:Sales', 'dept:Tech']) {
      await focusCell(document.querySelector<HTMLElement>(`[data-row-id="${group}"] [role="gridcell"]`)!);
      await fireEvent.keyDown(gridEl(), { key: 'Enter' });
    }
    await waitFor(() => expect(cellEl('a', 'dept')).toBeTruthy());
    await waitFor(() => expect(cellEl('d', 'dept')).toBeTruthy());
    await edit(ref, 'a', 'dept', 'Tech');
    // Tech group now holds Ada and Di.
    await waitFor(() => {
      const ids = rowIds();
      const tech = ids.findIndex((id) => id?.includes('Tech'));
      expect(ids.indexOf('a')).toBeGreaterThan(tech);
    });
    await waitFor(() => expect(cellEl('a', 'dept')).toHaveFocus());
  });

  test('a row filtered out after a commit moves focus to the nearest row', async () => {
    const { ref } = renderGrid({ data: items, initialConfig: { columnFilters: [{ id: 'dept', value: { kind: 'text', op: 'equals', value: 'Sales' } }] } });
    await waitFor(() => expect(rowIds()).toEqual(['a', 'b', 'c']));
    await edit(ref, 'b', 'dept', 'Tech');
    await waitFor(() => expect(rowIds()).toEqual(['a', 'c']));
    await waitFor(() => expect(cellEl('c', 'dept')).toHaveFocus());
  });

  test('a row that disappears while editing cancels the edit', async () => {
    const onCellEdit = vi.fn();
    const { rerender } = renderGrid({ data: items, onCellEdit });
    await focusCell(cellEl('b', 'name')!);
    await fireEvent.keyDown(gridEl(), { key: 'F2' });
    const input = await screen.findByRole('textbox', { name: 'Edit Name' });
    await fireEvent.input(input, { target: { value: 'Zed' } });
    await rerender({ data: items.filter((i) => i.id !== 'b') });
    await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Edit Name' })).not.toBeInTheDocument());
    await flush();
    expect(onCellEdit).not.toHaveBeenCalled();
  });
});
