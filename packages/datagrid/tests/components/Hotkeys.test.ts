// Every default hotkey (React's `defaultHotkeys` in `features/hotkeys/useGridHotkeys.ts` and the actions `DataGrid.tsx`
// hands it), the fixed navigation keys of React's `navigate`, and hotkey isolation between grids. React covers most of
// these only in code and in a few twins (SidebarTabs Mod+B, ToolbarControls Mod+E, EditUndo Mod+Z, MasterDetail
// Alt+Enter, the help key in ShortcutsDialog.test.ts); these pin each action with its default key, a `bindings`
// override, `bindings: null` and `enabled: false`. Mod is Ctrl in jsdom (not a Mac), and a key presses Ctrl *or* Meta,
// never both (CLAUDE.md).
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type CellEditParams, type DataGridProps, type DataGridRef, type GridColumnDef, type GridHotkeyAction } from '../../src';
import { defaultHotkeys } from '../../src/features/hotkeys/useGridHotkeys';
import { flatColumns, makePeople, type Person } from '../fixtures';
import DetailHost from './fixtures/DetailHost.svelte';

let ref: DataGridRef<Person>;

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) => {
  const utils = render(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId: (r: Person) => r.id, ...props });
  ref = utils.component as unknown as DataGridRef<Person>;
  return utils;
};

const gridEl = () => document.querySelector<HTMLElement>('[role="grid"], [role="treegrid"]')!;
const cellOf = (row: string, col: string) => document.querySelector<HTMLElement>(`[data-row-id="${row}"] [role="gridcell"][data-col-id="${col}"]`)!;
const rowOf = (id: string) => document.querySelector<HTMLElement>(`[role="row"][data-row-id="${id}"]`)!;
async function focusCell(el: HTMLElement) {
  await fireEvent.mouseDown(el);
  await fireEvent.mouseUp(el);
}
const frame = () => new Promise((r) => setTimeout(r, 30));

/** A keydown as Chrome on Linux or Windows sends it for a hotkey string ('Mod+Shift+L'). */
function keyInit(hotkey: string): KeyboardEventInit {
  const parts = hotkey.split('+');
  const key = parts.pop() as string;
  const mods = new Set(parts);
  const shift = mods.has('Shift');
  let k = key;
  let code = key;
  if (/^[A-Za-z]$/.test(key)) {
    k = shift ? key.toUpperCase() : key.toLowerCase();
    code = `Key${key.toUpperCase()}`;
  } else if (key === '/') {
    k = shift ? '?' : '/';
    code = 'Slash';
  } else if (key === 'Space') {
    k = ' ';
    code = 'Space';
  }
  return { key: k, code, ctrlKey: mods.has('Mod') || mods.has('Control'), shiftKey: shift, altKey: mods.has('Alt'), metaKey: mods.has('Meta') };
}
const press = (hotkey: string, target: HTMLElement = gridEl()) => fireEvent.keyDown(target, keyInit(hotkey));

let clipboard: string[] = [];
let edits: CellEditParams<Person>[][] = [];
beforeEach(() => {
  clipboard = [];
  edits = [];
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn(async (t: string) => void clipboard.push(t)) } });
});
afterEach(() => vi.restoreAllMocks());

const selectedCells = () => document.querySelectorAll('[role="gridcell"][aria-selected="true"]').length;
const align = (id: string) => ref.getConfig().alignment[id]?.align;
const groupRow = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="row"][aria-level="1"]')].find((r) => r.textContent?.includes(label))!;

// The editing actions need editable columns; every edit lands in `edits`.
const editableColumns: GridColumnDef<Person>[] = flatColumns.map((c) => ({ ...c, meta: { ...c.meta, editable: true } }) as GridColumnDef<Person>);
const editProps: Partial<DataGridProps<Person>> = { columns: editableColumns, onCellsEdit: (e: CellEditParams<Person>[]) => void edits.push(e) };
const lastEdits = () => (edits.at(-1) ?? []).map((e) => `${e.rowId}.${e.columnId}=${String(e.newValue)}:${e.source}`);

interface ActionCase {
  action: GridHotkeyAction;
  props?: Partial<DataGridProps<Person>>;
  /** Puts the grid where the action works (a focused cell, something to undo); never through a hotkey. */
  setup: () => Promise<void> | void;
  /** Whether the action ran. */
  ran: () => boolean;
}

const cases: ActionCase[] = [
  { action: 'copy', setup: () => focusCell(cellOf('1', 'firstName')), ran: () => clipboard.includes('First1') },
  { action: 'selectAll', setup: () => focusCell(cellOf('1', 'firstName')), ran: () => selectedCells() === 20 },
  {
    action: 'toggleRowSelection',
    props: { selectionMode: 'multiple' },
    setup: () => focusCell(cellOf('2', 'firstName')),
    ran: () => rowOf('2').getAttribute('aria-selected') === 'true',
  },
  {
    action: 'focusSearch',
    setup: () => focusCell(cellOf('1', 'firstName')),
    ran: () => document.activeElement === screen.getByRole('searchbox'),
  },
  {
    action: 'openFilter',
    setup: () => focusCell(cellOf('1', 'lastName')),
    ran: () => !!screen.queryByRole('dialog', { name: 'Filter Last name' }),
  },
  // Age is a number column, right-aligned by default.
  { action: 'alignLeft', setup: () => focusCell(cellOf('1', 'age')), ran: () => align('age') === 'left' },
  { action: 'alignCenter', setup: () => focusCell(cellOf('1', 'firstName')), ran: () => align('firstName') === 'center' },
  { action: 'alignRight', setup: () => focusCell(cellOf('1', 'firstName')), ran: () => align('firstName') === 'right' },
  {
    action: 'cyclePin',
    setup: () => focusCell(cellOf('1', 'firstName')),
    ran: () => ref.getConfig().columnPinning.left?.includes('firstName') ?? false,
  },
  {
    action: 'toggleSidebar',
    setup: () => focusCell(cellOf('1', 'firstName')),
    ran: () => !!screen.queryByRole('complementary'),
  },
  {
    action: 'undo',
    setup: async () => {
      flushSync(() => ref.setConfig({ alignment: { firstName: { align: 'center' } } }));
      await focusCell(cellOf('1', 'firstName'));
    },
    ran: () => align('firstName') === undefined,
  },
  {
    action: 'redo',
    setup: async () => {
      flushSync(() => ref.setConfig({ alignment: { firstName: { align: 'center' } } }));
      flushSync(() => ref.undo());
      await focusCell(cellOf('1', 'firstName'));
    },
    ran: () => align('firstName') === 'center',
  },
  {
    action: 'export',
    setup: () => focusCell(cellOf('1', 'firstName')),
    ran: () => !!screen.queryByRole('dialog', { name: 'Export' }),
  },
  {
    action: 'help',
    setup: () => focusCell(cellOf('1', 'firstName')),
    ran: () => !!screen.queryByRole('dialog', { name: 'Keyboard shortcuts' }),
  },
  {
    action: 'toggleExpand',
    props: { initialConfig: { grouping: ['city'] } },
    setup: () => focusCell(within(groupRow('Paris')).getAllByRole('gridcell')[1]!),
    ran: () => groupRow('Paris').getAttribute('aria-expanded') === 'true',
  },
  {
    action: 'clearCells',
    props: editProps,
    setup: () => focusCell(cellOf('1', 'firstName')),
    ran: () => lastEdits().join() === '1.firstName=:clear',
  },
  {
    // A two-row range, selected with the mouse (Shift+ArrowDown is a hotkey, off with `enabled: false`).
    action: 'fillDown',
    props: { ...editProps, fillHandle: true },
    setup: async () => {
      await focusCell(cellOf('1', 'lastName'));
      await fireEvent.mouseDown(cellOf('2', 'lastName'), { shiftKey: true });
      await fireEvent.mouseUp(cellOf('2', 'lastName'));
    },
    ran: () => lastEdits().join() === '2.lastName=Last1:fill',
  },
];

// A key nothing else in the grid answers.
const OTHER_KEY = 'Alt+K';

describe('default hotkeys, one action at a time', () => {
  for (const c of cases) {
    const key = defaultHotkeys[c.action];

    it(`${c.action}: ${key} runs it`, async () => {
      renderGrid(c.props);
      await c.setup();
      expect(c.ran()).toBe(false);
      await press(key);
      await waitFor(() => expect(c.ran()).toBe(true));
    });

    it(`${c.action}: hotkeys.bindings moves it to another key`, async () => {
      renderGrid({ ...c.props, hotkeys: { bindings: { [c.action]: OTHER_KEY } } });
      await c.setup();
      await press(key);
      await frame();
      expect(c.ran()).toBe(false);
      await press(OTHER_KEY);
      await waitFor(() => expect(c.ran()).toBe(true));
    });

    it(`${c.action}: hotkeys.bindings null turns it off`, async () => {
      renderGrid({ ...c.props, hotkeys: { bindings: { [c.action]: null } } });
      await c.setup();
      await press(key);
      await frame();
      expect(c.ran()).toBe(false);
    });

    it(`${c.action}: hotkeys.enabled false turns it off`, async () => {
      renderGrid({ ...c.props, hotkeys: { enabled: false } });
      await c.setup();
      await press(key);
      await frame();
      expect(c.ran()).toBe(false);
    });
  }

  it('a disabled default key is not taken over by anything else', async () => {
    renderGrid({ hotkeys: { bindings: { selectAll: null } } });
    await focusCell(cellOf('1', 'firstName'));
    // Mod+A is left to the browser: the grid neither handles nor cancels it.
    expect(await press('Mod+A')).toBe(true);
    expect(selectedCells()).toBe(1);
  });

  it('a handled key cancels the browser default', async () => {
    renderGrid();
    await focusCell(cellOf('1', 'firstName'));
    expect(await press('Mod+A')).toBe(false);
  });
});

describe('toggleExpand on tree rows', () => {
  interface Item {
    id: string;
    path: string[];
  }
  const items: Item[] = [
    { id: 'cv', path: ['Documents', 'cv.pdf'] },
    { id: 'cat', path: ['Pictures', 'cat.png'] },
  ];
  const renderTree = (props: Partial<DataGridProps<Item>> = {}) =>
    render(DataGrid<Item>, {
      columns: [{ accessorKey: 'id', header: 'Id' }],
      data: items,
      getRowId: (r: Item) => r.id,
      treeData: { getDataPath: (r: Item) => r.path },
      ...props,
    });
  const docs = () => document.querySelector<HTMLElement>('[role="row"][aria-level="1"]')!;

  it('Alt+Enter opens and closes the focused tree row, on any column', async () => {
    renderTree();
    await focusCell(docs().querySelector<HTMLElement>('[data-col-id="id"]')!);
    expect(docs()).toHaveAttribute('aria-expanded', 'false');
    await press('Alt+Enter');
    expect(docs()).toHaveAttribute('aria-expanded', 'true');
    await press('Alt+Enter');
    expect(docs()).toHaveAttribute('aria-expanded', 'false');
  });

  it('a leaf row ignores it', async () => {
    renderTree({ treeData: { getDataPath: (r: Item) => r.path, defaultExpanded: -1 } });
    const leaf = document.querySelector<HTMLElement>('[role="row"][data-row-id="cv"]')!;
    await focusCell(leaf.querySelector<HTMLElement>('[data-col-id="id"]')!);
    const before = document.querySelectorAll('[role="row"][aria-expanded="true"]').length;
    await press('Alt+Enter');
    expect(document.querySelectorAll('[role="row"][aria-expanded="true"]').length).toBe(before);
  });

  it('Alt+Enter closes an open group row too', async () => {
    renderGrid({ initialConfig: { grouping: ['city'] }, groupDefaultExpanded: -1 });
    await focusCell(within(groupRow('Paris')).getAllByRole('gridcell')[1]!);
    expect(groupRow('Paris')).toHaveAttribute('aria-expanded', 'true');
    await press('Alt+Enter');
    expect(groupRow('Paris')).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('navigation keys (React navigate)', () => {
  // 20 rows of 40px in a 600px body: all rendered (window + overscan), and one page is 600 / 40 − 1 header row = 14.
  const start = async (row: string, col: string, props: Partial<DataGridProps<Person>> = {}) => {
    renderGrid({ data: makePeople(20), rowHeight: 40, ...props });
    await focusCell(cellOf(row, col));
  };
  const focused = (row: string, col: string) => waitFor(() => expect(cellOf(row, col)).toHaveFocus());

  it('Home and End move to the first and last column of the row', async () => {
    await start('3', 'age');
    await press('Home');
    await focused('3', 'firstName');
    await press('End');
    await focused('3', 'city');
  });

  it('PageDown and PageUp move one page of rows, stopping at the first and last row', async () => {
    await start('1', 'lastName');
    await press('PageDown');
    await focused('15', 'lastName');
    await press('PageDown');
    await focused('20', 'lastName');
    await press('PageUp');
    await focused('6', 'lastName');
    await press('PageUp');
    await focused('1', 'lastName');
  });

  it('Mod+End and Mod+Home move to the last and first cell of the grid', async () => {
    await start('4', 'lastName');
    await press('Mod+End');
    await focused('20', 'city');
    await press('Mod+Home');
    await focused('1', 'firstName');
  });

  it('a page is measured from the body height and the row height', async () => {
    await start('1', 'age', { rowHeight: 100 });
    // 600 / 100 − 1 header row = 5.
    await press('PageDown');
    await focused('6', 'age');
  });

  it('the keys never move past the system columns: Home lands on the first data column after the checkboxes', async () => {
    await start('2', 'city', { selectionMode: 'multiple', checkboxSelection: true });
    await press('Home');
    await focused('2', 'firstName');
  });

  it('hotkeys.enabled false turns off arrow and page navigation too', async () => {
    await start('3', 'age', { hotkeys: { enabled: false } });
    expect(cellOf('3', 'age')).toHaveAttribute('data-focused', 'true');
    // Not handled, so not cancelled either: the browser keeps its own scrolling keys.
    for (const k of ['ArrowDown', 'ArrowLeft', 'Home', 'End', 'PageDown', 'Mod+End']) {
      expect(await press(k)).toBe(true);
    }
    await frame();
    expect(document.querySelectorAll('[data-focused="true"]')).toHaveLength(1);
    expect(cellOf('3', 'age')).toHaveAttribute('data-focused', 'true');
  });
});

describe('hotkey isolation', () => {
  it('two grids on a page never answer each other’s keys', async () => {
    renderGrid({ 'aria-label': 'One' });
    renderGrid({ 'aria-label': 'Two' });
    const one = screen.getByRole('grid', { name: 'One' });
    const two = screen.getByRole('grid', { name: 'Two' });
    const cellIn = (g: HTMLElement, row: string, col: string) => g.querySelector<HTMLElement>(`[data-row-id="${row}"] [data-col-id="${col}"]`)!;
    await focusCell(cellIn(one, '1', 'firstName'));
    await focusCell(cellIn(two, '3', 'age'));
    // Keys on grid Two: Two moves and selects; One keeps its cell and selects nothing.
    await press('ArrowDown', two);
    await waitFor(() => expect(cellIn(two, '4', 'age')).toHaveFocus());
    await press('Mod+A', two);
    expect(two.querySelectorAll('[aria-selected="true"]').length).toBe(20);
    expect(one.querySelectorAll('[role="gridcell"][aria-selected="true"]').length).toBe(1);
    expect(cellIn(one, '1', 'firstName')).toHaveAttribute('tabindex', '0');
    // A grid-level action (the sidebar) opens only Two's.
    await press('Mod+B', two);
    const roots = document.querySelectorAll('.dg-root');
    await waitFor(() => expect(within(roots[1] as HTMLElement).getByRole('complementary')).toBeInTheDocument());
    expect(within(roots[0] as HTMLElement).queryByRole('complementary')).toBeNull();
  });

  it('a grid in a detail panel and its outer grid never answer each other’s keys', async () => {
    render(DetailHost<Person>, {
      'aria-label': 'Outer',
      columns: flatColumns,
      data: makePeople(3),
      getRowId: (r: Person) => r.id,
      height: 500,
      nested: { 'aria-label': 'Nested', columns: flatColumns, data: makePeople(2), getRowId: (r: Person) => `n-${r.id}`, height: 200 },
    });
    const outer = screen.getByRole('grid', { name: 'Outer' });
    await focusCell(outer.querySelector<HTMLElement>('[data-row-id="1"] [data-col-id="firstName"]')!);
    await press('Alt+Enter', outer);
    const nested = await screen.findByRole('grid', { name: 'Nested' });
    const [outerRoot, nestedRoot] = [...document.querySelectorAll<HTMLElement>('.dg-root')];
    await focusCell(nested.querySelector<HTMLElement>('[data-row-id="n-1"] [data-col-id="firstName"]')!);

    // Keys in the nested grid: its own select-all, sidebar and shortcuts; the outer grid does nothing.
    await press('Mod+A', nested);
    expect(nested.querySelectorAll('[role="gridcell"][aria-selected="true"]').length).toBe(8);
    expect(outer.querySelector('[data-row-id="2"] [aria-selected="true"]')).toBeNull();
    await press('Mod+B', nested);
    await waitFor(() => expect(within(nestedRoot!).getByRole('complementary')).toBeInTheDocument());
    expect([...outerRoot!.querySelectorAll('[role="complementary"]')].filter((c) => !nestedRoot!.contains(c))).toEqual([]);
    await press('Alt+Enter', nested);
    // The outer row's panel (holding the nested grid) stays open.
    expect(screen.getByRole('grid', { name: 'Nested' })).toBeInTheDocument();

    // Keys in the outer grid never reach the nested one.
    await focusCell(outer.querySelector<HTMLElement>('[data-row-id="2"] [data-col-id="firstName"]')!);
    const nestedSelected = nested.querySelectorAll('[role="gridcell"][aria-selected="true"]').length;
    await press('Mod+A', outer);
    expect(nested.querySelectorAll('[role="gridcell"][aria-selected="true"]').length).toBe(nestedSelected);
  });

  it('a key the nested grid leaves alone does not fall through to the outer grid', async () => {
    render(DetailHost<Person>, {
      'aria-label': 'Outer',
      columns: flatColumns,
      data: makePeople(3),
      getRowId: (r: Person) => r.id,
      height: 500,
      nested: {
        'aria-label': 'Nested',
        columns: flatColumns,
        data: makePeople(2),
        getRowId: (r: Person) => `n-${r.id}`,
        height: 200,
        hotkeys: { enabled: false },
      },
    });
    const outer = screen.getByRole('grid', { name: 'Outer' });
    await focusCell(outer.querySelector<HTMLElement>('[data-row-id="1"] [data-col-id="firstName"]')!);
    await press('Alt+Enter', outer);
    const nested = await screen.findByRole('grid', { name: 'Nested' });
    await focusCell(nested.querySelector<HTMLElement>('[data-row-id="n-1"] [data-col-id="firstName"]')!);
    // The keys bubble through the outer grid's elements; it checks the target and leaves them (and their default).
    for (const k of ['Mod+B', 'Shift+/', 'Mod+A', 'Alt+Enter', 'ArrowDown']) expect(await press(k, nested)).toBe(true);
    await frame();
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    const outerSelected = [...outer.querySelectorAll('[role="gridcell"][aria-selected="true"]')].filter((c) => !nested.contains(c));
    expect(outerSelected).toHaveLength(1);
    expect(screen.getByRole('grid', { name: 'Nested' })).toBeInTheDocument();
  });
});
