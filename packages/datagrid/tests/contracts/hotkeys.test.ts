// Spike S3: @tanstack/svelte-hotkeys 1.1 (core 1.1; React runs core 0.47) with the grid's options.
import { fireEvent, render, screen } from '@testing-library/svelte';
import { formatForDisplay } from '@tanstack/svelte-hotkeys';
import { tick } from 'svelte';
import HotkeyGrid from './fixtures/HotkeyGrid.svelte';
import HotkeyPage from './fixtures/HotkeyPage.svelte';

function setup() {
  const log = vi.fn();
  const appKeys = vi.fn();
  const view = render(HotkeyPage, { log, appKeys });
  const cell = (name: string) => screen.getByText(`${name} cell`);
  const calls = () => log.mock.calls.map(([entry]) => entry);
  return { view, log, appKeys, cell, calls };
}

describe('svelte-hotkeys contract (S3)', () => {
  it('a key in one grid fires only that grid', async () => {
    const { cell, calls } = setup();
    await tick();
    await fireEvent.keyDown(cell('A'), { key: 'ArrowDown', code: 'ArrowDown' });
    expect(calls()).toEqual(['A:down']);
  });

  it('a key in a grid nested in a detail panel fires only the inner grid', async () => {
    const { cell, calls } = setup();
    await tick();
    await fireEvent.keyDown(cell('Inner'), { key: 'ArrowDown', code: 'ArrowDown' });
    expect(calls()).toEqual(['Inner:down']);
  });

  it("leaves keys from plain content in a grid's own detail panel to the panel", async () => {
    const { calls } = setup();
    await tick();
    await fireEvent.keyDown(screen.getByText('Panel text'), { key: 'ArrowDown', code: 'ArrowDown' });
    await fireEvent.keyDown(screen.getByText('Panel text'), { key: ' ', code: 'Space' });
    expect(calls()).toEqual([]);
  });

  it('handles navigation keys from a gridcell inside the targeted grid', async () => {
    const { cell, calls } = setup();
    await tick();
    await fireEvent.keyDown(cell('B'), { key: ' ', code: 'Space' });
    expect(calls()).toEqual(['B:toggle']);
  });

  it('matches modifiers exactly: Ctrl and Meta together fire nothing for Mod+Z', async () => {
    const { cell, calls } = setup();
    await tick();
    await fireEvent.keyDown(cell('A'), { key: 'z', code: 'KeyZ', ctrlKey: true, metaKey: true });
    expect(calls()).toEqual([]);
    await fireEvent.keyDown(cell('A'), { key: 'z', code: 'KeyZ', ctrlKey: true });
    expect(calls()).toEqual(['A:undo']);
  });

  it('ignores keys typed into an input inside the grid', async () => {
    const { calls } = setup();
    await tick();
    const input = screen.getByLabelText('A input');
    await fireEvent.keyDown(input, { key: 'ArrowDown', code: 'ArrowDown' });
    await fireEvent.keyDown(input, { key: ' ', code: 'Space' });
    expect(calls()).toEqual([]);
  });

  it('matches Shift+/', async () => {
    const { cell, calls } = setup();
    await tick();
    await fireEvent.keyDown(cell('A'), { key: '?', code: 'Slash', shiftKey: true });
    expect(calls()).toEqual(['A:help']);
  });

  it('never stops an app key handler above the grid', async () => {
    const { cell, calls, appKeys } = setup();
    await tick();
    await fireEvent.keyDown(cell('A'), { key: 'ArrowDown', code: 'ArrowDown' });
    expect(calls()).toEqual(['A:down']);
    expect(appKeys).toHaveBeenCalledWith('ArrowDown');
  });

  it('stops listening once unmounted', async () => {
    const { view, log } = setup();
    await tick();
    const cell = screen.getByText('A cell');
    view.unmount();
    document.body.append(cell);
    await fireEvent.keyDown(cell, { key: 'ArrowDown', code: 'ArrowDown' });
    expect(log).not.toHaveBeenCalled();
    cell.remove();
  });

  it('registers several grids with the same keys without conflict warnings', async () => {
    // Each grid's attachment has its own target, and core 1.1 only compares registrations on one target.
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    setup();
    await tick();
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it.each([
    ['allow', false],
    ['warn', true],
  ] as const)(
    'rebinding an action onto a key taken on the same target, conflictBehavior %s: warns = %s',
    async (conflictBehavior, warns) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(HotkeyGrid, { name: 'A', log: vi.fn(), rebind: true, conflictBehavior });
      await tick();
      expect(warn.mock.calls.flat().join(' ').includes('already registered')).toBe(warns);
      warn.mockRestore();
    },
  );

  it('formats shortcuts for display the same as core 0.47 does in React', () => {
    for (const platform of ['mac', 'windows'] as const) {
      expect(KEYS.map((k) => formatForDisplay(k, { platform }))).toEqual(REACT_047[platform]);
    }
  });
});

// Recorded from React's @tanstack/hotkeys 0.47.0 on 2026-12-22 (DECISIONS: Phase 1 spike results).
// `Shift+/` isn't in the DisplayHotkey type though it formats at runtime (React casts it too).
const KEYS = ['Mod+Shift+Z', 'Mod+C', 'Alt+ArrowDown', 'Shift+/', 'Mod+Shift+L', 'Delete', 'Space', 'Alt+Enter'] as Parameters<
  typeof formatForDisplay
>[0][];
const REACT_047 = {
  mac: ['⇧ ⌘ Z', '⌘ C', '⌥ ↓', '⇧ /', '⇧ ⌘ L', '⌦', '␣', '⌥ ↵'],
  windows: ['Ctrl+Shift+Z', 'Ctrl+C', 'Alt+↓', 'Shift+/', 'Ctrl+Shift+L', '⌦', '␣', 'Alt+↵'],
};
