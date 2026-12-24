// Svelte-only: the grid's own headers use @dnd-kit/svelte the way the Phase 1 contract (tests/contracts/dnd.test.ts)
// pins it. jsdom has no layout, so dnd-kit can't resolve a drop target here: moves by pointer and keyboard are covered
// by the header e2e (Phase 6), and the move rules by tests/unit/columnTree.test.ts.
import { fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { DataGrid, type GridColumnDef } from '../../src';
import { makePeople, type Person } from '../fixtures';

beforeAll(() => {
  // dnd-kit reads these once a drag starts; jsdom lacks them (CLAUDE.md).
  document.getAnimations ??= () => [];
  Element.prototype.getAnimations ??= () => [];
  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
  document.elementFromPoint ??= () => null;
});

const getRowId = (r: Person) => r.id;
const header = (name: RegExp) => screen.getByRole('columnheader', { name });
// dnd-kit starts a keyboard drag asynchronously; wait as long before deciding nothing was lifted.
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

describe('column drag on the grid headers', () => {
  it('dragging a column\'s resize handle resizes without picking the column up', async () => {
    // dnd-kit's pointer sensor listens on the header itself; Svelte delegates `onpointerdown` to the root, so only a
    // native listener on the handle stops the event in time (React's synthetic listeners don't have this problem).
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: 'firstName', header: 'First name' },
      { accessorKey: 'lastName', header: 'Last name' },
    ];
    render(DataGrid<Person>, { columns, data: makePeople(3), getRowId });
    const first = header(/^First name/);
    const handle = screen.getByRole('separator', { name: 'Resize First name' });
    await fireEvent.pointerDown(handle, { clientX: 100, clientY: 10, pointerId: 1, button: 0, isPrimary: true });
    for (const x of [110, 130, 160]) await fireEvent.pointerMove(document, { clientX: x, clientY: 10, pointerId: 1, isPrimary: true });
    await settle();
    expect(first.style.opacity).toBe('1');
    await fireEvent.pointerUp(document, { clientX: 160, clientY: 10, pointerId: 1, isPrimary: true });
  });

  it('Space picks a column header up, without sorting it', async () => {
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: 'firstName', header: 'First name' },
      { accessorKey: 'lastName', header: 'Last name' },
    ];
    render(DataGrid<Person>, { columns, data: makePeople(3), getRowId });
    const first = header(/^First name/);
    first.focus();
    await fireEvent.keyDown(first, { key: ' ', code: 'Space' });
    await waitFor(() => expect(first.style.opacity).toBe('0.5'));
    expect(first).toHaveAttribute('aria-sort', 'none');
    await fireEvent.keyDown(first, { key: 'Escape', code: 'Escape' });
    await waitFor(() => expect(first.style.opacity).toBe('1'));
  });

  it('Enter sorts a header and does not pick it up', async () => {
    const columns: GridColumnDef<Person>[] = [{ accessorKey: 'firstName', header: 'First name' }];
    render(DataGrid<Person>, { columns, data: makePeople(3), getRowId });
    const first = header(/^First name/);
    first.focus();
    await fireEvent.keyDown(first, { key: 'Enter', code: 'Enter' });
    await settle();
    expect(first.style.opacity).toBe('1');
    expect(first).toHaveAttribute('aria-sort', 'ascending');
  });

  it('a column with lockPosition cannot be picked up', async () => {
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: 'firstName', header: 'First name', meta: { lockPosition: true } },
      { accessorKey: 'lastName', header: 'Last name' },
    ];
    render(DataGrid<Person>, { columns, data: makePeople(3), getRowId });
    const first = header(/^First name/);
    first.focus();
    await fireEvent.keyDown(first, { key: ' ', code: 'Space' });
    await settle();
    expect(first.style.opacity).toBe('1');
  });
});
