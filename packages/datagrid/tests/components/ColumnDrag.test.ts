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

  // dnd-kit/dom fires the header's dragover onto itself in the same tick as dragstart and writes only the latest
  // announcement, so "is over First name" replaced "Picked up" unheard (D49; e2e/grid.spec.ts 'column drag announcements' in a real browser).
  it('Space announces that the column was picked up', async () => {
    const real = Element.prototype.getBoundingClientRect;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const h = this.closest('[role="columnheader"]');
      if (!h) return real.call(this);
      const x = [...document.querySelectorAll('[role="columnheader"]')].indexOf(h) * 150;
      return { x, y: 0, left: x, top: 0, width: 150, height: 32, right: x + 150, bottom: 32, toJSON() {} } as DOMRect;
    });
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: 'firstName', header: 'First name' },
      { accessorKey: 'lastName', header: 'Last name' },
    ];
    render(DataGrid<Person>, { columns, data: makePeople(3), getRowId });
    await waitFor(() => expect(document.querySelector('[id^="DndLiveRegion-"]')).not.toBeNull());
    const seen: string[] = [];
    const observer = new MutationObserver(() => {
      for (const el of document.querySelectorAll('[id^="DndLiveRegion-"]')) if (el.textContent) seen.push(el.textContent);
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true });
    const first = header(/^First name/);
    try {
      first.focus();
      await fireEvent.keyDown(first, { key: ' ', code: 'Space' });
      await waitFor(() => expect(first.style.opacity).toBe('0.5'));
      await settle();
    } finally {
      // Restore even when the lift times out, so one failure doesn't spill into the next tests.
      observer.disconnect();
      await fireEvent.keyDown(first, { key: 'Escape', code: 'Escape' });
      vi.restoreAllMocks();
    }
    expect(seen).toContain('Picked up column First name.');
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

  // React (`HeaderCell.tsx`): the header's own keydown runs before dnd-kit's document listener, so Enter on a lifted
  // column sorts it (the activator does nothing mid-drag) and dnd-kit then drops it (Enter is an end key). Phase 7
  // audit M1.
  it('Enter on a picked-up header drops it and sorts it, as in React', async () => {
    const columns: GridColumnDef<Person>[] = [
      { accessorKey: 'firstName', header: 'First name' },
      { accessorKey: 'lastName', header: 'Last name' },
    ];
    render(DataGrid<Person>, { columns, data: makePeople(3), getRowId });
    const first = header(/^First name/);
    first.focus();
    await fireEvent.keyDown(first, { key: ' ', code: 'Space' });
    await waitFor(() => expect(first.style.opacity).toBe('0.5'));
    await fireEvent.keyDown(first, { key: 'Enter', code: 'Enter' });
    await waitFor(() => expect(first.style.opacity).toBe('1'));
    expect(first).toHaveAttribute('aria-sort', 'ascending');
  });

  it('a grid with many headers adds one window keydown listener per drag context, not one per header', () => {
    // Enter on a lifted header sorts it from a window capture listener (it must run before dnd-kit's); one per header
    // cell meant one per rendered header, each run on every key press anywhere on the page.
    const columns: GridColumnDef<Person>[] = Array.from({ length: 8 }, (_, i) => ({
      id: `c${i}`,
      accessorFn: (r: Person) => r.firstName,
      header: `Column ${i}`,
    }));
    const add = vi.spyOn(window, 'addEventListener');
    const { unmount } = render(DataGrid<Person>, { columns, data: makePeople(3), getRowId });
    expect(screen.getAllByRole('columnheader')).toHaveLength(8);
    const keydowns = () => add.mock.calls.filter(([type]) => type === 'keydown').length;
    expect(keydowns()).toBeLessThanOrEqual(2);
    const remove = vi.spyOn(window, 'removeEventListener');
    unmount();
    expect(remove.mock.calls.filter(([type]) => type === 'keydown').length).toBe(keydowns());
    add.mockRestore();
    remove.mockRestore();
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
