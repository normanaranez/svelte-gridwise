// Svelte-only: right-to-left behaviour React implements in `DataGrid.tsx`'s `navigate` (the `swap` of left and right,
// which tree and group expand/collapse keys deliberately skip), the logical pinned regions (`sticky start-0` /
// `end-0`) and TanStack's `columnResizeDirection` (`Resizing.test.ts`). React tests only the root `dir` here
// (`DataGridBehaviour` RTL block) and the pinned side in a real browser (`e2e/grid.spec.ts`); the real-browser arrows
// and resize drag are in `e2e/grid.spec.ts` too.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { DataGrid, type DataGridProps, type GridColumnDef } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId: (r: Person) => r.id, height: 400, dir: 'rtl', ...props });

const gridEl = () => document.querySelector<HTMLElement>('[role="grid"], [role="treegrid"]')!;
const cellOf = (row: string, col: string) => document.querySelector<HTMLElement>(`[data-row-id="${row}"] [role="gridcell"][data-col-id="${col}"]`)!;
async function focusCell(el: HTMLElement) {
  await fireEvent.mouseDown(el);
  await fireEvent.mouseUp(el);
}
const press = (key: string, init: Partial<KeyboardEventInit> = {}) => fireEvent.keyDown(gridEl(), { key, ...init });
const selected = () =>
  [...document.querySelectorAll<HTMLElement>('[role="gridcell"][aria-selected="true"]')].map(
    (c) => `${c.closest<HTMLElement>('[data-row-id]')!.dataset.rowId}.${c.dataset.colId}`,
  );

describe('RTL keyboard', () => {
  // Columns firstName, lastName, age, city: in RTL firstName is the right-most, so ← goes to the next column.
  it('in RTL, ArrowLeft moves to the next column and ArrowRight to the previous one', async () => {
    renderGrid();
    await focusCell(cellOf('2', 'lastName'));
    await press('ArrowLeft');
    await waitFor(() => expect(cellOf('2', 'age')).toHaveFocus());
    await press('ArrowRight');
    await press('ArrowRight');
    await waitFor(() => expect(cellOf('2', 'firstName')).toHaveFocus());
  });

  it('without dir, ArrowLeft moves to the previous column', async () => {
    renderGrid({ dir: undefined });
    await focusCell(cellOf('2', 'lastName'));
    await press('ArrowLeft');
    await waitFor(() => expect(cellOf('2', 'firstName')).toHaveFocus());
  });

  it('in RTL, Shift+ArrowLeft extends the range to the next column and Shift+ArrowRight to the previous one', async () => {
    renderGrid();
    await focusCell(cellOf('3', 'lastName'));
    await press('ArrowLeft', { shiftKey: true });
    expect(selected().sort()).toEqual(['3.age', '3.lastName']);
    await focusCell(cellOf('3', 'lastName'));
    await press('ArrowRight', { shiftKey: true });
    expect(selected().sort()).toEqual(['3.firstName', '3.lastName']);
  });

  it('in RTL, Home and End still go to the first and the last column', async () => {
    renderGrid();
    await focusCell(cellOf('2', 'lastName'));
    await press('End');
    await waitFor(() => expect(cellOf('2', 'city')).toHaveFocus());
    await press('Home');
    await waitFor(() => expect(cellOf('2', 'firstName')).toHaveFocus());
  });

  it('in RTL, ArrowRight still expands and ArrowLeft collapses a tree row, as in React', async () => {
    interface Item {
      id: string;
      path: string[];
      size?: number;
    }
    const items: Item[] = [
      { id: 'cv', path: ['Documents', 'cv.pdf'], size: 10 },
      { id: 'cat', path: ['Pictures', 'cat.png'], size: 5 },
    ];
    const columns: GridColumnDef<Item>[] = [{ accessorKey: 'size', header: 'Size', meta: { dataType: 'number' } }];
    render(DataGrid<Item>, { columns, data: items, getRowId: (r: Item) => r.id, height: 400, dir: 'rtl', treeData: { getDataPath: (r: Item) => r.path } });
    const docsRow = () => screen.getAllByRole('row').find((r) => r.textContent?.includes('Documents'))!;
    await focusCell(within(docsRow()).getAllByRole('gridcell').find((c) => c.dataset.colId === 'dg-tree')!);
    await press('ArrowRight');
    expect(docsRow()).toHaveAttribute('aria-expanded', 'true');
    await press('ArrowLeft');
    expect(docsRow()).toHaveAttribute('aria-expanded', 'false');
  });

  it('in RTL, ArrowRight still expands and ArrowLeft collapses a group row, as in React', async () => {
    renderGrid({ initialConfig: { grouping: ['city'] } });
    const paris = () => screen.getAllByRole('row').find((r) => r.textContent?.includes('Paris') && r.hasAttribute('aria-expanded'))!;
    await focusCell(within(paris()).getAllByRole('gridcell')[0]!);
    await press('ArrowRight');
    expect(paris()).toHaveAttribute('aria-expanded', 'true');
    await press('ArrowLeft');
    expect(paris()).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('RTL layout', () => {
  it('start-pinned columns sit in the sticky start region, which is the right edge in RTL', () => {
    renderGrid({ initialConfig: { columnPinning: { left: ['firstName'], right: ['city'] } } });
    const start = cellOf('1', 'firstName').closest('.dg-pinned-start')!;
    const end = cellOf('1', 'city').closest('.dg-pinned-end')!;
    // Logical insets: `start-0` is `inset-inline-start`, so the root's dir decides the side (checked in e2e).
    expect(start.className).toMatch(/\bsticky\b.*\bstart-0\b/);
    expect(end.className).toMatch(/\bsticky\b.*\bend-0\b/);
    expect(gridEl().closest('.dg-root')).toHaveAttribute('dir', 'rtl');
  });
});
