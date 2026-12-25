// The 0.1.0 release shipped with some typed names whose features weren't finished (D18, CLAUDE.md rule 14). They live
// in one list (`src/core/comingSoon.ts`); using one warns once in development and changes nothing else. The list is
// empty since the shortcuts dialog landed, so the grid here sees injected entries: finished names standing in for
// unfinished ones, which keeps the mechanism tested for the next name that joins the list.
import { render } from '@testing-library/svelte';
import type { MockInstance } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef } from '../../src';
import type { ComingSoonEntry } from '../../src/core/comingSoon';
import { COMING_SOON, comingSoonMessage, warnComingSoon } from '../../src/core/comingSoon';
import { resetWarnings } from '../../src/core/warnOnce';
import { flatColumns, makePeople, type Person } from '../fixtures';

const INJECTED = vi.hoisted(
  (): ComingSoonEntry[] => [
    { kind: 'prop', name: 'toolbarControls.density', used: (p) => !!p.toolbarControls?.density },
    { kind: 'prop', name: 'hotkeys.bindings.help', used: (p) => p.hotkeys?.bindings?.help != null },
    { kind: 'meta', name: 'meta.headerAlign' },
  ],
);

// The grid imports the list and `warnComingSoonProps` from this module; both now see the injected entries.
vi.mock('../../src/core/comingSoon', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/core/comingSoon')>();
  return {
    ...actual,
    COMING_SOON: INJECTED,
    warnComingSoonProps: (props: Parameters<typeof actual.warnComingSoonProps>[0]) => actual.warnComingSoonProps(props, INJECTED),
  };
});

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId: (r: Person) => r.id, ...props });

let warn: MockInstance<typeof console.warn>;
beforeEach(() => {
  resetWarnings();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => warn.mockRestore());

const comingSoonWarnings = () =>
  warn.mock.calls.map((c) => String(c[0])).filter((m) => m.startsWith('[svelte-gridwise]') && m.includes('coming soon'));

const actualList = async () => (await vi.importActual<typeof import('../../src/core/comingSoon')>('../../src/core/comingSoon')).COMING_SOON;

describe('coming soon', () => {
  it('words the warning as the release notes do', () => {
    expect(comingSoonMessage('rowDrag')).toBe('[svelte-gridwise] "rowDrag" is coming soon and has no effect yet.');
  });

  it('lists every unfinished name once', async () => {
    const names = (await actualList()).map((e) => e.name);
    expect(new Set(names).size).toBe(names.length);
    // The shortcuts dialog's names left the list when it landed (Step C, group 16).
    expect(names).not.toContain('openShortcuts');
    expect(names).not.toContain('toolbarControls.shortcuts');
    expect(names).not.toContain('hotkeys.bindings.help');
    // The grid under test sees the injected list.
    expect(COMING_SOON).toBe(INJECTED);
  });

  it('says nothing for a grid that uses only finished features', () => {
    renderGrid({ toolbarControls: { search: true, undoRedo: true, export: true, shortcuts: true } });
    expect(comingSoonWarnings()).toEqual([]);
  });

  it('warns once for each unfinished prop that is used', async () => {
    const { rerender } = renderGrid({ toolbarControls: { density: true }, hotkeys: { bindings: { help: 'Mod+H' } } });
    await rerender({ toolbarControls: { density: true }, hotkeys: { bindings: { help: 'Mod+H' } }, height: 300 });
    expect(comingSoonWarnings().sort()).toEqual([
      comingSoonMessage('hotkeys.bindings.help'),
      comingSoonMessage('toolbarControls.density'),
    ]);
  });

  it('does not warn for an unfinished prop turned off', () => {
    renderGrid({ toolbarControls: { density: false }, hotkeys: { bindings: { help: null } } });
    expect(comingSoonWarnings()).toEqual([]);
  });

  it('the warning a ref stub calls is logged once, in development', () => {
    // What an unfinished ref method's stub in DataGrid.svelte runs; checked directly while no ref entry exists.
    warnComingSoon('x');
    warnComingSoon('x');
    expect(comingSoonWarnings()).toEqual([comingSoonMessage('x')]);
  });

  it('every unfinished ref method can be called: it warns once and does nothing', async () => {
    const ref = renderGrid().component as unknown as DataGridRef<Person>;
    // No ref method is unfinished today, so this loop runs zero times; it becomes live when a `kind: 'ref'` entry
    // joins the list (the test above covers the warning itself meanwhile).
    const refEntries = (await actualList()).filter((e) => e.kind === 'ref');
    for (const entry of refEntries) {
      const method = ref[entry.name as keyof DataGridRef<Person>] as unknown as () => void;
      expect(typeof method).toBe('function');
      expect(() => method()).not.toThrow();
      method();
    }
    expect(comingSoonWarnings()).toEqual(refEntries.map((e) => comingSoonMessage(e.name)));
    // A method that left the list works and no longer warns.
    ref.openShortcuts();
    expect(comingSoonWarnings()).toEqual(refEntries.map((e) => comingSoonMessage(e.name)));
  });

  it('warns for an unfinished column meta field that is used', () => {
    const [first, ...rest] = flatColumns;
    renderGrid({ columns: [{ ...first!, meta: { ...first!.meta, headerAlign: 'right' } }, ...rest] });
    expect(comingSoonWarnings()).toEqual([comingSoonMessage('meta.headerAlign')]);
  });
});
