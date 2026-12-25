// Svelte-only: React has no component test for its locale (only `tests/unit/locale.test.ts`, twinned). These render the
// grid with a marker locale (every string `⟦key⟧`, every function returning `⟦key⟧`), drive each feature into the state
// where React renders a key, and assert the marker is on screen: as text, an accessible name, a placeholder, a title, an
// `aria-roledescription`, or an announcement. Keys React never renders are listed with the reason instead
// (FEATURE_PARITY §4). Locale strings are also accessible names: several assertions find controls by them.
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { DataGrid, en, type DataGridProps, type FetchPageParams, type GridColumnDef, type GridLocale, type GridView } from '../../src';
import { flatColumns, groupedColumns, makePeople, type Person } from '../fixtures';
import LocaleSwitcher from './fixtures/LocaleSwitcher.svelte';

type Key = Exclude<keyof GridLocale, 'code' | 'shortcutLabels'>;

/** Every string `⟦key⟧`; every function returns `⟦key⟧` whatever its arguments. `code` stays a valid BCP 47 tag. */
function markerLocale(): GridLocale {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(en)) {
    if (k === 'code' || k === 'shortcutLabels') out[k] = v;
    else out[k] = typeof v === 'function' ? () => `⟦${k}⟧` : `⟦${k}⟧`;
  }
  return out as unknown as GridLocale;
}

// Filter chips lower-case the operator ("first name contains “x”"), as React's do.
const byLower = new Map(Object.keys(en).map((k) => [k.toLowerCase(), k]));
const markersIn = (text: string) => [...text.matchAll(/⟦(\w+)⟧/g)].map((m) => byLower.get(m[1]!.toLowerCase()) ?? m[1]!);

/** Markers anywhere in the document now: text, attribute values (names, placeholders, titles, role descriptions). */
const onScreen = () => new Set(markersIn(document.body.innerHTML));

/** Markers written at any moment from now on, so announcements a live region replaces are seen too. */
function recordAnnouncements() {
  const seen = new Set<string>();
  const observer = new MutationObserver((records) => {
    for (const r of records) {
      markersIn(r.target.textContent ?? '').forEach((k) => seen.add(k));
      r.addedNodes.forEach((n) => markersIn(n.textContent ?? '').forEach((k) => seen.add(k)));
    }
  });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  return { seen, stop: () => observer.disconnect() };
}

const missing = (keys: readonly Key[], seen: Set<string> = onScreen()) => keys.filter((k) => !seen.has(k));

const getRowId = (r: Person) => r.id;
const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId, height: 400, locale: markerLocale(), ...props });
const header = (id: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!;
const frame = () => new Promise((r) => setTimeout(r, 30));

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

describe('locale prop', () => {
  it('a partial locale overrides the strings it names and keeps English for the rest', () => {
    render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId, locale: { searchPlaceholder: 'Buscar…', grid: 'Tabla' } });
    expect(screen.getByRole('grid', { name: 'Tabla' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox')).toHaveAttribute('placeholder', 'Buscar…');
    expect(screen.getByRole('searchbox')).toHaveAccessibleName(en.search);
    expect(screen.getByRole('button', { name: en.columnMenu('First name') })).toBeInTheDocument();
  });

  it('a partial shortcutLabels keeps the English labels it leaves out', async () => {
    render(DataGrid<Person>, {
      columns: flatColumns,
      data: makePeople(3),
      getRowId,
      toolbarControls: { shortcuts: true },
      locale: { shortcutLabels: { copy: 'Kopieren' } },
    });
    await fireEvent.click(screen.getByRole('button', { name: en.shortcuts }));
    const dialog = await screen.findByRole('dialog', { name: en.shortcutsTitle });
    expect(dialog).toHaveTextContent('Kopieren');
    expect(dialog).toHaveTextContent(en.shortcutLabels.selectAll!);
  });

  it('a new locale re-renders the strings, accessible names, number formats and chip instructions', async () => {
    render(LocaleSwitcher);
    const grid = screen.getByRole('treegrid');
    expect(grid).toHaveAccessibleName(en.grid);
    expect(screen.getByRole('searchbox')).toHaveAttribute('placeholder', en.searchPlaceholder);
    expect(screen.getAllByRole('gridcell').some((c) => c.textContent?.includes('1,234.5'))).toBe(true);
    const chip = document.querySelector<HTMLElement>('[data-dg-group-chip] [aria-roledescription]')!;
    // dnd-kit adds the hidden description a moment after the chips mount.
    await waitFor(() => expect(chip).toHaveAccessibleDescription(en.groupChipInstructions));

    await fireEvent.click(screen.getByRole('button', { name: 'Deutsch' }));
    expect(grid).toHaveAccessibleName('Datenraster');
    expect(screen.getByRole('searchbox')).toHaveAttribute('placeholder', 'Alle Spalten durchsuchen…');
    expect(screen.getByRole('button', { name: 'Spaltenmenü Age' })).toBeInTheDocument();
    expect(screen.getAllByRole('gridcell').some((c) => c.textContent?.includes('1.234,5'))).toBe(true);
    expect(chip).toHaveAttribute('aria-roledescription', 'Gruppen-Chip');
    expect(chip).toHaveAccessibleDescription('Leertaste zum Aufnehmen.');
  });
});

describe('every locale group renders from the locale', () => {
  it('identity and status: grid, loading, loadingMore, noRows, noRowsFiltered, error, retry, endOfData, rowsCount, renderError', async () => {
    const seen = new Set<string>();
    const take = () => onScreen().forEach((k) => seen.add(k));

    renderGrid();
    take(); // grid (the grid's name), rowsCount (footer)
    cleanup();
    renderGrid({ data: [] });
    take(); // noRows
    cleanup();
    renderGrid({ initialConfig: { columnFilters: [{ id: 'firstName', value: { kind: 'text', op: 'equals', value: 'nobody' } }] } });
    take(); // noRowsFiltered
    cleanup();
    renderGrid({ data: undefined, fetchPage: () => new Promise<never>(() => {}), loadingState: 'Fetching' });
    take(); // loading (the loading state's name)
    cleanup();
    renderGrid({ data: undefined, fetchPage: async () => Promise.reject(new Error('down')) });
    await waitFor(() => expect(onScreen().has('retry')).toBe(true));
    take(); // error, retry
    cleanup();
    renderGrid({
      data: undefined,
      fetchPage: (p: FetchPageParams) => (p.pageParam === undefined ? Promise.resolve({ rows: makePeople(3), nextCursor: 1 }) : new Promise<never>(() => {})),
    });
    await waitFor(() => expect(onScreen().has('loadingMore')).toBe(true));
    take();
    cleanup();
    renderGrid({ data: undefined, fetchPage: async () => ({ rows: makePeople(3), nextCursor: null }) });
    await waitFor(() => expect(onScreen().has('endOfData')).toBe(true));
    cleanup();
    seen.add('endOfData');
    const throwing: GridColumnDef<Person>[] = [
      ...flatColumns,
      {
        id: 'bad',
        header: 'Bad',
        cell: () => {
          throw new Error('bad cell');
        },
      },
    ];
    renderGrid({ columns: throwing, onRenderError: () => {} });
    take(); // renderError
    expect(missing(['grid', 'loading', 'loadingMore', 'noRows', 'noRowsFiltered', 'error', 'retry', 'endOfData', 'rowsCount', 'renderError'], seen)).toEqual([]);
    expect(screen.getAllByRole('img', { name: '⟦renderError⟧' }).length).toBeGreaterThan(0);
  });

  it('identity: code formats numbers and dates', () => {
    const columns: GridColumnDef<Person>[] = [{ accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } }];
    const data = [{ ...makePeople(1)[0]!, age: 1234.5 }];
    render(DataGrid<Person>, { columns, data, getRowId, locale: { code: 'de-DE' } });
    expect(within(screen.getByRole('grid')).getByText('1.234,5')).toBeInTheDocument();
  });

  it('quick search: search, searchPlaceholder, clearSearch', async () => {
    renderGrid();
    const box = screen.getByRole('searchbox', { name: '⟦search⟧' });
    expect(box).toHaveAttribute('placeholder', '⟦searchPlaceholder⟧');
    await userEvent.type(box, 'First1');
    expect(screen.getByRole('button', { name: '⟦clearSearch⟧' })).toBeInTheDocument();
    expect(missing(['search', 'searchPlaceholder', 'clearSearch'])).toEqual([]);
  });

  it('toolbar and density: density, the three densities, shortcuts, undo, redo (toggleSidebar is never rendered, as in React)', () => {
    renderGrid({ toolbarControls: { undoRedo: true, density: true, shortcuts: true } });
    expect(screen.getByRole('button', { name: '⟦undo⟧' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '⟦redo⟧' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '⟦shortcuts⟧' })).toBeInTheDocument();
    expect(missing(['density', 'densityCompact', 'densityStandard', 'densityComfortable', 'shortcuts', 'undo', 'redo'])).toEqual([]);
  });

  it('sorting: sortAscending, sortDescending, clearSort in the header menu of a sorted column', async () => {
    renderGrid({ initialConfig: { sorting: [{ id: 'age', desc: false }] } });
    await fireEvent.contextMenu(header('age'));
    const menu = screen.getByRole('menu', { name: '⟦columnMenu⟧' });
    for (const k of ['sortAscending', 'sortDescending', 'clearSort']) expect(within(menu).getByText(`⟦${k}⟧`)).toBeInTheDocument();
  });

  it('column menu, pinning, alignment, sizing: all 19 keys', async () => {
    renderGrid({ columns: groupedColumns, initialConfig: { sidebarOpen: true, grouping: ['city'], columnPinning: { left: ['age'], right: [] } }, showGroupPanel: true });
    const seen = onScreen();
    await fireEvent.contextMenu(header('age'));
    onScreen().forEach((k) => seen.add(k));
    await fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await fireEvent.contextMenu(header('city'));
    onScreen().forEach((k) => seen.add(k));
    expect(
      missing(
        [
          'pinLeft', 'pinRight', 'unpin', 'alignLeft', 'alignCenter', 'alignRight', 'cellAlignment', 'headerAlignment',
          'autosizeColumn', 'autosizeAll', 'sizeColumnsToFit', 'hideColumn', 'resetColumn', 'resetColumns', 'columnMenu',
          'resizeColumn', 'dragColumn', 'groupBy', 'ungroup',
        ],
        seen,
      ),
    ).toEqual([]);
  });

  it('filter operators and editors: every operator, value, set filter and chip label (apply and reset are never rendered, as in React)', async () => {
    const columns: GridColumnDef<Person>[] = [...flatColumns, { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } }];
    // A "between" filter on Age shows the second value field.
    renderGrid({ columns, initialConfig: { columnFilters: [{ id: 'age', value: { kind: 'number', op: 'between', value: 1, valueTo: 100 } }] } });
    const seen = new Set<string>();
    for (const id of ['firstName', 'age', 'joined', 'city']) {
      await userEvent.click(within(header(id)).getByRole('button', { name: /^⟦filter⟧/ }));
      await frame();
      onScreen().forEach((k) => seen.add(k));
      await fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    }
    expect(
      missing(
        [
          'filterContains', 'filterNotContains', 'filterEquals', 'filterStartsWith', 'filterEndsWith', 'filterBlank',
          'filterNotBlank', 'filterNotEquals', 'filterLessThan', 'filterLessThanOrEqual', 'filterGreaterThan',
          'filterGreaterThanOrEqual', 'filterBetween', 'filterOn', 'filterBefore', 'filterAfter', 'filterToday',
          'filterLast7Days', 'filterThisMonth', 'filterValue', 'filterValueTo', 'filterOperator', 'filterSearchValues',
          'filterSelectAll',
        ],
        seen,
      ),
    ).toEqual([]);
  });

  it('saved views: all 13 keys', async () => {
    const builtIn: GridView = { id: 'top', name: 'Top', readOnly: true, config: { version: 1, columnOrder: [], columnSizing: {}, columnVisibility: {}, columnPinning: { left: [], right: [] }, sorting: [], columnFilters: [], alignment: {} } };
    const sidebar = { views: true, defaultTab: 'views' } as const;
    renderGrid({ sidebar, initialConfig: { sidebarOpen: true } });
    const seen = onScreen(); // noView
    cleanup();
    renderGrid({ sidebar, initialConfig: { sidebarOpen: true }, views: [builtIn] });
    const panel = within(screen.getByRole('tabpanel', { name: '⟦views⟧' }));
    await fireEvent.input(panel.getByRole('textbox', { name: '⟦viewName⟧' }), { target: { value: 'Mine' } });
    await fireEvent.click(panel.getByRole('button', { name: '⟦saveAsNewView⟧' }));
    await fireEvent.click(header('firstName')); // sorts: the active view is now modified
    await fireEvent.click(panel.getByRole('button', { name: '⟦setDefaultView⟧ Mine' }));
    await fireEvent.click(panel.getByRole('button', { name: '⟦duplicateView⟧ Mine' }));
    onScreen().forEach((k) => seen.add(k));
    expect(
      missing(
        ['viewName', 'saveView', 'saveAsNewView', 'renameView', 'duplicateView', 'deleteView', 'setDefaultView', 'defaultView', 'viewModified', 'noView', 'builtIn', 'copySuffix', 'newViewName'],
        seen,
      ),
    ).toEqual([]);
  });

  it('row groups section and group chips: names, instructions and keyboard announcements', async () => {
    renderGrid({ sidebar: { columns: true }, initialConfig: { sidebarOpen: true }, showGroupPanel: true });
    const seen = onScreen(); // rowGroups, rowGroupsEmpty, groupByColumn
    cleanup();
    // jsdom has no layout: give the panel and the chips boxes so dnd-kit can find a target for a keyboard move.
    const real = Element.prototype.getBoundingClientRect;
    const box = (x: number, y: number, width: number, height: number) =>
      ({ x, y, left: x, top: y, width, height, right: x + width, bottom: y + height, toJSON() {} }) as DOMRect;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      if (this.matches('[data-dg-group-panel]')) return box(0, 0, 400, 40);
      const chip = this.closest('[data-dg-group-chip]');
      if (chip) return box(10 + [...document.querySelectorAll('[data-dg-group-chip]')].indexOf(chip) * 100, 10, 80, 20);
      return real.call(this);
    });
    renderGrid({ sidebar: { columns: true }, initialConfig: { sidebarOpen: true, grouping: ['city', 'lastName'] }, showGroupPanel: true });
    onScreen().forEach((k) => seen.add(k)); // moveGroupUp, moveGroupDown, groupChipRoleDescription, groupChipInstructions
    const announced = recordAnnouncements();
    const handle = () => document.querySelector<HTMLElement>('[data-dg-group-chip="city"] [aria-roledescription]')!;
    const key = (code: string, k = code) => fireEvent.keyDown(document.activeElement ?? handle(), { key: k, code });
    // dnd-kit lifts and settles asynchronously (CLAUDE.md): wait for the handle's pressed state each time.
    const lift = async () => {
      handle().focus();
      await key('Space', ' ');
      await waitFor(() => expect(handle()).toHaveAttribute('aria-pressed', 'true'));
    };
    await lift();
    await key('Escape');
    await waitFor(() => expect(announced.seen.has('groupChipCancelled')).toBe(true));
    // React's useSortable: aria-pressed only while dragged. It goes as the drag ends, a little before dnd-kit is ready
    // for the next lift (its own aria-pressed="false" came a frame later), so let it settle.
    await waitFor(() => expect(handle()).not.toHaveAttribute('aria-pressed'));
    await frame();
    await frame();
    await lift();
    for (let i = 0; i < 12; i++) {
      await key('ArrowRight');
      await frame();
    }
    // Moves are announced as they happen (React's live region; dnd-kit/dom's own debounced them 500 ms, D49).
    await waitFor(() => expect(announced.seen.has('groupChipMoved')).toBe(true), { timeout: 2000 });
    await key('Escape');
    announced.stop();
    announced.seen.forEach((k) => seen.add(k));
    expect(
      missing(
        ['rowGroups', 'rowGroupsEmpty', 'moveGroupUp', 'moveGroupDown', 'groupByColumn', 'groupChipRoleDescription', 'groupChipInstructions', 'groupChipMoved', 'groupChipCancelled'],
        seen,
      ),
    ).toEqual([]);
  });

  // dnd-kit/dom fires the chip's dragover onto itself in the same tick as dragstart, and its live region writes only the
  // latest announcement a frame later, so "Moved to position n" replaced "Picked up" before anything was written (React's
  // @dnd-kit/core announces the two in separate renders). The real browser check is e2e/grouping.spec.ts.
  it('lifting a group chip announces groupChipPickedUp', async () => {
    const real = Element.prototype.getBoundingClientRect;
    const box = (x: number, y: number, width: number, height: number) =>
      ({ x, y, left: x, top: y, width, height, right: x + width, bottom: y + height, toJSON() {} }) as DOMRect;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      if (this.matches('[data-dg-group-panel]')) return box(0, 0, 400, 40);
      const chip = this.closest('[data-dg-group-chip]');
      if (chip) return box(10 + [...document.querySelectorAll('[data-dg-group-chip]')].indexOf(chip) * 100, 10, 80, 20);
      return real.call(this);
    });
    renderGrid({ initialConfig: { grouping: ['city', 'lastName'] }, showGroupPanel: true });
    const handle = () => document.querySelector<HTMLElement>('[data-dg-group-chip="city"] [aria-roledescription]')!;
    // The chips' live region (DndLiveRegion, in the grid portal once it exists).
    await waitFor(() => expect(document.querySelector('[id^="DndLiveRegion-"]')).not.toBeNull());
    const announced = recordAnnouncements();
    handle().focus();
    await fireEvent.keyDown(handle(), { key: ' ', code: 'Space' });
    await waitFor(() => expect(handle()).toHaveAttribute('aria-pressed', 'true'));
    await frame();
    await frame();
    announced.stop();
    await fireEvent.keyDown(handle(), { key: 'Escape', code: 'Escape' });
    expect([...announced.seen]).toContain('groupChipPickedUp');
  });
});
