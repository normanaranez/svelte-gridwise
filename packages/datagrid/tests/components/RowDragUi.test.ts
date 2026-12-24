// Svelte-only row drag tests: what React's twins leave to e2e or don't pin (Vue's fix for `rowDrag` turned off mid-drag,
// refocus after a keyboard drop, teardown mid-drag, auto-scroll, grouping, stability across prop changes).
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { describe, expect, test, vi } from 'vitest';
import { DataGrid, type DataGridProps, type GridColumnDef, type RowDropEvent } from '../../src';

interface Item {
  id: string;
  name: string;
  team: string;
}

const items: Item[] = [
  { id: 'a', name: 'Ada', team: 'x' },
  { id: 'b', name: 'Bob', team: 'x' },
  { id: 'c', name: 'Cy', team: 'y' },
  { id: 'd', name: 'Di', team: 'y' },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'team', header: 'Team' },
];

function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const onRowDrop = vi.fn<(e: RowDropEvent<Item>) => void>();
  const utils = render(DataGrid<Item>, { columns, data: items, getRowId: (r: Item) => r.id, height: 400, rowDrag: true, onRowDrop, ...props });
  return { onRowDrop, ...utils };
}

const rowEl = (id: string) => document.querySelector<HTMLElement>(`[data-row-id="${id}"]`)!;
const handleOf = (id: string) => rowEl(id)?.querySelector<HTMLButtonElement>('[data-dg-drag-handle]') ?? null;
const key = (k: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key: k });
const lift = async (id: string) => {
  flushSync(() => handleOf(id)!.focus());
  await key(' ');
};
const rect = (top: number, height: number) => () => ({ top, bottom: top + height, height, left: 0, right: 300, width: 300, x: 0, y: top, toJSON: () => ({}) });

describe('row drag (Svelte)', () => {
  test('the grip column has a name for screen readers', () => {
    renderGrid();
    expect(screen.getAllByRole('columnheader')[0]).toHaveTextContent('Drag to move row');
  });

  test('after a keyboard drop, focus goes back to the grip', async () => {
    const { onRowDrop } = renderGrid();
    await lift('b');
    await key('ArrowDown');
    // Focus moved inside the grid (as when the grip scrolls away): the keys still belong to the drag.
    flushSync(() => rowEl('a').querySelector<HTMLElement>('[data-col-id="name"]')!.focus());
    await key(' ');
    expect(onRowDrop).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(document.activeElement).toBe(handleOf('b')));
  });

  test('after Escape, focus goes back to the grip', async () => {
    renderGrid();
    await lift('b');
    await key('ArrowDown');
    flushSync(() => rowEl('a').querySelector<HTMLElement>('[data-col-id="name"]')!.focus());
    await key('Escape');
    await waitFor(() => expect(document.activeElement).toBe(handleOf('b')));
  });

  test('Tab ends a keyboard drag', async () => {
    const { onRowDrop } = renderGrid();
    await lift('b');
    await key('ArrowDown');
    await key('Tab');
    expect(rowEl('c')).not.toHaveAttribute('data-drop');
    await key(' ');
    expect(onRowDrop).not.toHaveBeenCalled();
  });

  test('while a row is lifted, other keys wait, but Ctrl and Cmd shortcuts pass', async () => {
    renderGrid();
    await lift('b');
    expect(await key('x')).toBe(false);
    expect(await fireEvent.keyDown(document.activeElement!, { key: 'c', ctrlKey: true })).toBe(true);
    expect(await fireEvent.keyDown(document.activeElement!, { key: 'c', metaKey: true })).toBe(true);
  });

  test('focus leaving the grid ends a keyboard drag even when it comes back', async () => {
    const { onRowDrop } = renderGrid();
    const input = document.createElement('input');
    document.body.appendChild(input);
    try {
      await lift('b');
      await key('ArrowDown');
      flushSync(() => input.focus());
      flushSync(() => handleOf('b')!.focus());
      expect(rowEl('c')).not.toHaveAttribute('data-drop');
      await key(' ');
      await key(' ');
      expect(onRowDrop).not.toHaveBeenCalled();
    } finally {
      input.remove();
    }
  });

  test('during a pointer drag, keys typed outside the grid are left alone', async () => {
    renderGrid();
    const input = document.createElement('input');
    document.body.appendChild(input);
    try {
      await fireEvent.mouseDown(handleOf('a')!, { button: 0, clientX: 10, clientY: 20 });
      await fireEvent.mouseMove(document, { clientX: 50, clientY: 60 });
      expect(await fireEvent.keyDown(input, { key: 'Escape' })).toBe(true);
      expect(rowEl('a')).toHaveAttribute('data-dragging');
      await fireEvent.mouseUp(document, { clientX: 50, clientY: 60 });
    } finally {
      input.remove();
    }
  });

  test('a click on a grip does not reach the row', async () => {
    const onRowClick = vi.fn();
    renderGrid({ onRowClick });
    await fireEvent.click(handleOf('b')!);
    expect(onRowClick).not.toHaveBeenCalled();
    await fireEvent.click(rowEl('b').querySelector('[data-col-id="name"]')!);
    expect(onRowClick).toHaveBeenCalledTimes(1);
  });

  test('turning rowDrag off while a row is lifted releases the keys', async () => {
    const { onRowDrop, rerender } = renderGrid();
    await lift('b');
    await key('ArrowDown');
    await rerender({ rowDrag: false });
    expect(handleOf('b')).toBeNull();
    expect(rowEl('c')).not.toHaveAttribute('data-drop');
    expect(await fireEvent.keyDown(document.body, { key: 'x' })).toBe(true);
    await rerender({ rowDrag: true });
    await fireEvent.keyDown(document.body, { key: ' ' });
    expect(onRowDrop).not.toHaveBeenCalled();
  });

  test('turning rowDrag off during a pointer drag ends it', async () => {
    const { onRowDrop, rerender } = renderGrid();
    const target = rowEl('c');
    target.getBoundingClientRect = rect(100, 40);
    const original = document.elementFromPoint;
    document.elementFromPoint = () => target;
    try {
      await fireEvent.mouseDown(handleOf('a')!, { button: 0, clientX: 10, clientY: 20 });
      await fireEvent.mouseMove(document, { clientX: 10, clientY: 135 });
      await rerender({ rowDrag: false });
      expect(document.body.style.cursor).toBe('');
      await fireEvent.mouseMove(document, { clientX: 10, clientY: 136 });
      expect(document.body.style.cursor).toBe('');
      expect(rowEl('a')).not.toHaveAttribute('data-dragging');
      await fireEvent.mouseUp(document, { clientX: 10, clientY: 136 });
    } finally {
      document.elementFromPoint = original;
    }
    expect(onRowDrop).not.toHaveBeenCalled();
  });

  test('unmounting during a pointer drag restores the cursor and stops listening', async () => {
    const { onRowDrop, unmount } = renderGrid();
    const target = rowEl('c');
    target.getBoundingClientRect = rect(100, 40);
    const original = document.elementFromPoint;
    document.elementFromPoint = () => target;
    try {
      await fireEvent.mouseDown(handleOf('a')!, { button: 0, clientX: 10, clientY: 20 });
      await fireEvent.mouseMove(document, { clientX: 10, clientY: 135 });
      expect(document.body.style.cursor).toBe('grabbing');
      unmount();
      expect(document.body.style.cursor).toBe('');
      expect(await fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(true);
      await fireEvent.mouseUp(document, { clientX: 10, clientY: 135 });
    } finally {
      document.elementFromPoint = original;
    }
    expect(onRowDrop).not.toHaveBeenCalled();
  });

  test('a pointer held near the bottom edge scrolls the grid', async () => {
    renderGrid();
    const scroller = screen.getByRole('grid');
    let top = 0;
    Object.defineProperty(scroller, 'scrollTop', { configurable: true, get: () => top, set: (v: number) => (top = v) });
    scroller.getBoundingClientRect = rect(0, 400);
    await fireEvent.mouseDown(handleOf('a')!, { button: 0, clientX: 10, clientY: 20 });
    await fireEvent.mouseMove(document, { clientX: 10, clientY: 390 });
    await waitFor(() => expect(top).toBeGreaterThan(0));
    await fireEvent.keyDown(document.body, { key: 'Escape' });
    await fireEvent.mouseUp(document, { clientX: 10, clientY: 390 });
  });

  test('moving a lifted row with the keyboard scrolls its target into view', async () => {
    const many = Array.from({ length: 200 }, (_, i) => ({ id: `r${i}`, name: `Row ${i}`, team: 'x' }));
    renderGrid({ data: many });
    const scroller = screen.getByRole('grid');
    const scrollTo = vi.fn();
    Object.defineProperty(scroller, 'scrollTo', { configurable: true, value: scrollTo });
    await lift('r0');
    for (let i = 0; i < 40; i++) await key('ArrowDown');
    await waitFor(() => expect(scrollTo).toHaveBeenCalled());
    await key('Escape');
  });

  test('while grouped, group rows have no grip and the others are disabled', async () => {
    const { onRowDrop } = renderGrid({ initialConfig: { grouping: ['team'] }, groupDefaultExpanded: -1 } as Partial<DataGridProps<Item>>);
    const groupRow = document.querySelector<HTMLElement>('[role="row"][aria-expanded]')!;
    expect(groupRow.querySelector('[data-dg-drag-handle]')).toBeNull();
    expect(handleOf('a')).toHaveAttribute('aria-disabled', 'true');
    await lift('a');
    await key('ArrowDown');
    await key(' ');
    expect(onRowDrop).not.toHaveBeenCalled();
  });

  test('an unrelated prop change keeps the grips', async () => {
    const { rerender } = renderGrid();
    const grip = handleOf('b');
    await rerender({ canDropRow: () => true, onRowDrop: () => {} });
    expect(handleOf('b')).toBe(grip);
  });

  test('a right click on the grip lifts nothing', async () => {
    const { onRowDrop } = renderGrid();
    await fireEvent.mouseDown(handleOf('a')!, { button: 2, clientX: 10, clientY: 20 });
    await fireEvent.mouseMove(document, { clientX: 50, clientY: 60 });
    expect(document.querySelector('[data-dg-drag-preview]')).toBeNull();
    expect(rowEl('a')).not.toHaveAttribute('data-dragging');
    await fireEvent.mouseUp(document, { clientX: 50, clientY: 60 });
    expect(onRowDrop).not.toHaveBeenCalled();
  });
});

describe('row drag pointer targets (Svelte)', () => {
  /** Drags `from`'s grip over `over` at `fraction` of its height; returns the drop marker, then releases there. */
  async function dragOver(from: string, over: string, fraction: number, releaseFraction = fraction) {
    const target = rowEl(over);
    target.getBoundingClientRect = rect(100, 40);
    const original = document.elementFromPoint;
    document.elementFromPoint = () => target;
    try {
      await fireEvent.mouseDown(handleOf(from)!, { button: 0, clientX: 10, clientY: 20 });
      await fireEvent.mouseMove(document, { clientX: 10, clientY: 100 + 40 * fraction });
      const marker = target.getAttribute('data-drop');
      await fireEvent.mouseUp(document, { clientX: 10, clientY: 100 + 40 * releaseFraction });
      return marker;
    } finally {
      document.elementFromPoint = original;
    }
  }

  test('the drop follows where the pointer is released', async () => {
    const { onRowDrop } = renderGrid();
    expect(await dragOver('a', 'c', 0.9, 0.1)).toBe('after');
    expect(onRowDrop.mock.calls.at(-1)?.[0]).toMatchObject({ rowId: 'a', position: 'before', targetRowId: 'c' });
  });

  test('a row is never dropped on itself', async () => {
    const { onRowDrop } = renderGrid();
    expect(await dragOver('b', 'b', 0.1)).toBeNull();
    expect(onRowDrop).not.toHaveBeenCalled();
  });

  test('canDropRow is asked for pointer targets too', async () => {
    const { onRowDrop } = renderGrid({ canDropRow: (e) => e.targetRowId !== 'c' });
    expect(await dragOver('a', 'c', 0.9)).toBeNull();
    expect(onRowDrop).not.toHaveBeenCalled();
  });

  test('a tree row is never dropped into its own children', async () => {
    const tree = [
      { id: 'docs', name: 'Docs', team: 'x', parentId: null },
      { id: 'kid', name: 'Kid', team: 'x', parentId: 'docs' },
      { id: 'z', name: 'Zed', team: 'y', parentId: null },
    ];
    const { onRowDrop } = renderGrid({
      data: tree,
      treeData: { getParentId: (r: Item & { parentId: string | null }) => r.parentId, getLabel: (r: Item) => r.name, defaultExpanded: -1 },
    } as unknown as Partial<DataGridProps<Item>>);
    expect(await dragOver('docs', 'kid', 0.5)).toBeNull();
    expect(onRowDrop).not.toHaveBeenCalled();
    expect(await dragOver('kid', 'z', 0.5)).toBe('inside');
  });
});
