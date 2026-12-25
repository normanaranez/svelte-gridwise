// The keyboard shortcuts dialog (React's `ShortcutsDialog.tsx`), its `help` hotkey and the toolbar's hint titles. React
// covers these only through the twins (CellEditing, ExternalControls, ToolbarControls) and its e2e a11y spec; these pin
// the rest of React's behaviour in jsdom: portal, focus in and back, Escape, the Tab trap, ARIA, bindings and titles.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { formatForDisplay } from '@tanstack/svelte-hotkeys';
import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import { DataGrid, type DataGridProps } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) => {
  const utils = render(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId: (r: Person) => r.id, ...props });
  return { ref: utils.component, ...utils };
};
const grid = () => screen.getByRole('grid');
const dialog = () => screen.queryByRole('dialog', { name: 'Keyboard shortcuts' });
const pressHelp = () => fireEvent.keyDown(grid(), { key: '?', shiftKey: true });
const format = (k: string) => formatForDisplay(k as Parameters<typeof formatForDisplay>[0]);
/** The dialog's rows as [label, keys]. */
const rows = () =>
  within(dialog()!)
    .getAllByRole('row')
    .map((r) => [(r as HTMLTableRowElement).cells[0]?.textContent, (r as HTMLTableRowElement).cells[1]?.textContent]);

describe('shortcuts dialog', () => {
  it('Shift+/ opens a modal dialog titled by its heading, inside the grid', async () => {
    const { container } = renderGrid();
    await pressHelp();
    const d = dialog()!;
    expect(d).toBeInTheDocument();
    expect(d).toHaveAttribute('aria-modal', 'true');
    expect(d.getAttribute('aria-labelledby')).toBe(within(d).getByRole('heading', { name: 'Keyboard shortcuts' }).id);
    // Portalled into the grid's own portal element, so the theme variables apply.
    expect(container.querySelector('.dg-root')!.contains(d)).toBe(true);
  });

  it('lists each binding with platform-formatted keys, a rebound key as rebound and a disabled one not at all', async () => {
    renderGrid({ hotkeys: { bindings: { undo: 'Mod+U', copy: null } } });
    await pressHelp();
    const list = rows();
    expect(list).toContainEqual(['Move between cells', '↑ ↓ ← → · Home · End · PgUp · PgDn']);
    expect(list).toContainEqual(['Extend cell range', `${format('Shift')} + ↑ ↓ ← →`]);
    expect(list).toContainEqual(['Undo', format('Mod+U')]);
    expect(list).toContainEqual(['Show shortcuts', format('Shift+/')]);
    expect(list.map(([label]) => label)).not.toContain('Copy');
  });

  it('moves focus to its close button, and back to the opener when Escape closes it', async () => {
    renderGrid({ toolbarControls: { shortcuts: true } });
    const opener = screen.getByRole('button', { name: 'Keyboard shortcuts' });
    opener.focus();
    await fireEvent.click(opener);
    const close = within(dialog()!).getByRole('button', { name: 'Close' });
    expect(close).toHaveFocus();
    // Still there after the grid's own frame.
    await new Promise((r) => requestAnimationFrame(r));
    expect(close).toHaveFocus();
    await fireEvent.keyDown(close, { key: 'Escape' });
    expect(dialog()).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('keeps Tab inside the dialog', async () => {
    renderGrid();
    await pressHelp();
    const close = within(dialog()!).getByRole('button', { name: 'Close' });
    const allowed = await fireEvent.keyDown(close, { key: 'Tab' });
    expect(allowed).toBe(false);
    expect(close).toHaveFocus();
  });

  it('closes from its close button and from a press outside it, not from a press inside it', async () => {
    renderGrid();
    await pressHelp();
    await fireEvent.mouseDown(within(dialog()!).getByRole('heading'));
    expect(dialog()).toBeInTheDocument();
    await fireEvent.click(within(dialog()!).getByRole('button', { name: 'Close' }));
    expect(dialog()).not.toBeInTheDocument();
    await pressHelp();
    await fireEvent.mouseDown(dialog()!.parentElement!);
    expect(dialog()).not.toBeInTheDocument();
  });

  it("keys pressed in the dialog never reach the grid's shortcuts", async () => {
    renderGrid({ sidebar: { filters: true } });
    await pressHelp();
    await fireEvent.keyDown(within(dialog()!).getByRole('button', { name: 'Close' }), { key: 'b', ctrlKey: true });
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(dialog()).toBeInTheDocument();
  });

  it('hotkeys.bindings.help moves the shortcut, and null turns it off', async () => {
    const { unmount } = renderGrid({ hotkeys: { bindings: { help: 'Mod+H' } } });
    await pressHelp();
    expect(dialog()).not.toBeInTheDocument();
    await fireEvent.keyDown(grid(), { key: 'h', ctrlKey: true });
    expect(dialog()).toBeInTheDocument();
    unmount();
    renderGrid({ hotkeys: { bindings: { help: null } } });
    await pressHelp();
    expect(dialog()).not.toBeInTheDocument();
  });

  it('hotkeys.enabled false leaves Shift+/ alone, while the button and ref.openShortcuts still open it', async () => {
    const { ref } = renderGrid({ hotkeys: { enabled: false }, toolbarControls: { shortcuts: true } });
    await pressHelp();
    expect(dialog()).not.toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: 'Keyboard shortcuts' }));
    expect(dialog()).toBeInTheDocument();
    await fireEvent.keyDown(dialog()!, { key: 'Escape' });
    expect(dialog()).not.toBeInTheDocument();
    flushSync(() => ref.openShortcuts());
    expect(dialog()).toBeInTheDocument();
  });

  it('two grids each open their own dialog', async () => {
    renderGrid();
    renderGrid();
    const [first, second] = screen.getAllByRole('grid');
    await fireEvent.keyDown(second!, { key: '?', shiftKey: true });
    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(1));
    const roots = document.querySelectorAll('.dg-root');
    expect(roots[1]!.contains(screen.getByRole('dialog'))).toBe(true);
    expect(roots[0]!.contains(first!)).toBe(true);
  });
});

describe('toolbar shortcut hints', () => {
  it("adds each button's shortcut to its title", () => {
    renderGrid({ toolbarControls: { undoRedo: true, export: true, shortcuts: true } });
    const bar = within(screen.getByRole('toolbar'));
    expect(bar.getByRole('button', { name: 'Undo' })).toHaveAttribute('title', `Undo (${format('Mod+Z')})`);
    expect(bar.getByRole('button', { name: 'Redo' })).toHaveAttribute('title', `Redo (${format('Mod+Shift+Z')})`);
    expect(bar.getByRole('button', { name: /Export/ })).toHaveAttribute('title', `Export (${format('Mod+E')})`);
    expect(bar.getByRole('button', { name: 'Keyboard shortcuts' })).toHaveAttribute('title', `Keyboard shortcuts (${format('Shift+/')})`);
  });

  it('shows the plain label when the shortcut is off', () => {
    renderGrid({ toolbarControls: { undoRedo: true, shortcuts: true }, hotkeys: { bindings: { help: null, undo: null } } });
    const bar = within(screen.getByRole('toolbar'));
    expect(bar.getByRole('button', { name: 'Undo' })).toHaveAttribute('title', 'Undo');
    expect(bar.getByRole('button', { name: 'Keyboard shortcuts' })).toHaveAttribute('title', 'Keyboard shortcuts');
    expect(bar.getByRole('button', { name: 'Redo' })).toHaveAttribute('title', `Redo (${format('Mod+Shift+Z')})`);
  });

  it('shows plain labels when hotkeys are off', () => {
    renderGrid({ toolbarControls: { undoRedo: true }, hotkeys: { enabled: false } });
    expect(within(screen.getByRole('toolbar')).getByRole('button', { name: 'Undo' })).toHaveAttribute('title', 'Undo');
  });
});
