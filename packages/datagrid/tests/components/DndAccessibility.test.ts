// Svelte-only (Phase 7 audit M2, D14/D49): the drag-and-drop accessibility React's `@dnd-kit/core` gives the grid.
// React hands each `DndContext` `accessibility.container = portal`, so its instructions (`DndDescribedBy-…`, hidden) and
// its live region (`DndLiveRegion-…`, `role="status"`, `aria-live="assertive"`) render inside the grid, and the live
// region shows each announcement as it is made. `useSortable` sets `aria-roledescription` ("sortable" unless given),
// `aria-describedby`, `aria-disabled` and, on a `role="button"` element, `aria-pressed` only while it is dragged.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { DataGrid, en, type DataGridProps } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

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
afterEach(() => vi.restoreAllMocks());

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId: (r: Person) => r.id, height: 300, ...props });
const root = () => document.querySelector<HTMLElement>('.dg-root')!;
const header = (name: RegExp) => screen.getByRole('columnheader', { name });
const describedBy = (el: Element) => document.getElementById(el.getAttribute('aria-describedby') ?? '');

// Lay the headers out side by side, so dnd-kit's keyboard moves find a neighbour.
function layOutHeaders() {
  const real = Element.prototype.getBoundingClientRect;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const h = this.closest('[role="columnheader"]');
    if (!h) return real.call(this);
    const x = [...document.querySelectorAll('[role="columnheader"]')].indexOf(h) * 150;
    return { x, y: 0, left: x, top: 0, width: 150, height: 32, right: x + 150, bottom: 32, toJSON() {} } as DOMRect;
  });
}

describe('drag and drop accessibility, as React', () => {
  it('the instructions and the live region render in the grid portal, not in document.body', async () => {
    renderGrid();
    const regions = [...root().querySelectorAll<HTMLElement>('[id^="DndLiveRegion-"]')];
    expect(regions.length).toBeGreaterThan(0);
    for (const r of regions) {
      expect(r).toHaveAttribute('role', 'status');
      expect(r).toHaveAttribute('aria-live', 'assertive');
      expect(r).toHaveAttribute('aria-atomic', 'true');
    }
    const instructions = describedBy(header(/^First name/))!;
    expect(instructions.id).toMatch(/^DndDescribedBy-/);
    expect(root().contains(instructions)).toBe(true);
    expect(instructions.style.display).toBe('none');
    expect(instructions).toHaveTextContent('To pick up a column, press Space.');
    // dnd-kit/dom's own elements are not used.
    await new Promise((r) => setTimeout(r, 50));
    expect(document.querySelector('[id^="dnd-kit-"]')).toBeNull();
  });

  it("a column header has React's sortable attributes and never aria-grabbed", async () => {
    renderGrid({ columns: [{ ...flatColumns[0]!, meta: { lockPosition: true } }, ...flatColumns.slice(1)] });
    const first = header(/^First name/);
    const last = header(/^Last name/);
    expect(last).toHaveAttribute('aria-roledescription', 'sortable column header');
    expect(last).toHaveAttribute('aria-disabled', 'false');
    expect(first).toHaveAttribute('aria-disabled', 'true');
    await new Promise((r) => setTimeout(r, 50));
    for (const h of [first, last]) {
      expect(h).not.toHaveAttribute('aria-grabbed');
      expect(h).not.toHaveAttribute('aria-pressed');
    }
  });

  it('a move over another column is announced at once (no 500 ms wait)', async () => {
    layOutHeaders();
    renderGrid();
    const first = header(/^First name/);
    const region = describedBy(first)!.parentElement!.querySelector<HTMLElement>('[id^="DndLiveRegion-"]')!;
    first.focus();
    await fireEvent.keyDown(first, { key: ' ', code: 'Space' });
    await waitFor(() => expect(region).toHaveTextContent('Picked up column First name.'));
    await fireEvent.keyDown(first, { key: 'ArrowRight', code: 'ArrowRight' });
    await waitFor(() => expect(region).toHaveTextContent('Column First name is over Last name.'), { timeout: 250 });
    await fireEvent.keyDown(first, { key: 'Escape', code: 'Escape' });
    await waitFor(() => expect(region).toHaveTextContent('Moving column First name was cancelled.'));
  });

  it("the sidebar column grip is a sortable button: pressed only while dragged, never grabbed", async () => {
    renderGrid({ initialConfig: { sidebarOpen: true } });
    const aside = within(screen.getByRole('complementary'));
    const grip = aside.getByRole('button', { name: 'Move First name' });
    expect(grip).toHaveAttribute('aria-roledescription', 'sortable');
    expect(grip).toHaveAttribute('role', 'button');
    expect(grip).toHaveAttribute('tabindex', '0');
    expect(grip).toHaveAttribute('aria-disabled', 'false');
    expect(root().contains(describedBy(grip))).toBe(true);
    await new Promise((r) => setTimeout(r, 50));
    expect(grip).not.toHaveAttribute('aria-pressed');
    expect(grip).not.toHaveAttribute('aria-grabbed');
    grip.focus();
    await fireEvent.keyDown(grip, { key: ' ', code: 'Space' });
    await waitFor(() => expect(grip).toHaveAttribute('aria-pressed', 'true'));
    expect(grip).not.toHaveAttribute('aria-grabbed');
    await fireEvent.keyDown(grip, { key: 'Escape', code: 'Escape' });
    await waitFor(() => expect(grip).not.toHaveAttribute('aria-pressed'));
  });

  it('a group chip is described by the chip instructions inside the grid and pressed only while dragged', async () => {
    renderGrid({ showGroupPanel: true, initialConfig: { grouping: ['city'] } });
    const handle = document.querySelector<HTMLElement>('[data-dg-group-chip="city"] [aria-roledescription]')!;
    expect(handle).toHaveAttribute('aria-disabled', 'false');
    const instructions = describedBy(handle)!;
    expect(root().contains(instructions)).toBe(true);
    expect(instructions.textContent).toBe(en.groupChipInstructions);
    await new Promise((r) => setTimeout(r, 50));
    expect(handle).not.toHaveAttribute('aria-pressed');
    expect(handle).not.toHaveAttribute('aria-grabbed');
  });
});
