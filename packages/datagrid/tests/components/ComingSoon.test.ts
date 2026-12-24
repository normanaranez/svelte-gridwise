// The 0.1.0 release ships with some typed names whose features aren't finished (D18, CLAUDE.md rule 14). They live in
// one list (`src/core/comingSoon.ts`); using one warns once in development and changes nothing else.
import { render } from '@testing-library/svelte';
import type { MockInstance } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type GridColumnMeta } from '../../src';
import { COMING_SOON, comingSoonMessage } from '../../src/core/comingSoon';
import { resetWarnings } from '../../src/core/warnOnce';
import { flatColumns, makePeople, type Person } from '../fixtures';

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

describe('coming soon', () => {
  it('words the warning as the release notes do', () => {
    expect(comingSoonMessage('rowDrag')).toBe('[svelte-gridwise] "rowDrag" is coming soon and has no effect yet.');
  });

  it('lists every unfinished name once', () => {
    const names = COMING_SOON.map((e) => e.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toEqual(expect.arrayContaining(['openShortcuts', 'toolbarControls.shortcuts', 'hotkeys.bindings.help']));
  });

  it('says nothing for a grid that uses only finished features', () => {
    renderGrid({ toolbarControls: { search: true, undoRedo: true, density: true, export: true } });
    expect(comingSoonWarnings()).toEqual([]);
  });

  it('warns once for each unfinished prop that is used', async () => {
    const { rerender } = renderGrid({ toolbarControls: { shortcuts: true }, hotkeys: { bindings: { help: 'Mod+H' } } });
    await rerender({ toolbarControls: { shortcuts: true }, hotkeys: { bindings: { help: 'Mod+H' } }, height: 300 });
    expect(comingSoonWarnings().sort()).toEqual([
      comingSoonMessage('hotkeys.bindings.help'),
      comingSoonMessage('toolbarControls.shortcuts'),
    ]);
  });

  it('does not warn for an unfinished prop turned off', () => {
    renderGrid({ toolbarControls: { shortcuts: false }, hotkeys: { bindings: { help: null } } });
    expect(comingSoonWarnings()).toEqual([]);
  });

  it('every unfinished ref method can be called: it warns once and does nothing', () => {
    const ref = renderGrid().component as unknown as DataGridRef<Person>;
    for (const entry of COMING_SOON.filter((e) => e.kind === 'ref')) {
      const method = ref[entry.name as keyof DataGridRef<Person>] as unknown as () => void;
      expect(typeof method).toBe('function');
      expect(() => method()).not.toThrow();
      method();
    }
    expect(comingSoonWarnings()).toEqual(
      COMING_SOON.filter((e) => e.kind === 'ref').map((e) => comingSoonMessage(e.name)),
    );
  });

  it('warns for an unfinished column meta field that is used', () => {
    const metaEntries = COMING_SOON.filter((e) => e.kind === 'meta');
    // No meta field is unfinished today; this runs as soon as one is listed (`ComingSoonEntry` keeps the name real).
    if (metaEntries.length === 0) return;
    const meta = Object.fromEntries(metaEntries.map((e) => [e.name.replace(/^meta\./, ''), true])) as GridColumnMeta;
    const [first, ...rest] = flatColumns;
    renderGrid({ columns: [{ ...first!, meta: { ...first!.meta, ...meta } }, ...rest] });
    expect(comingSoonWarnings().sort()).toEqual(metaEntries.map((e) => comingSoonMessage(e.name)).sort());
  });
});
