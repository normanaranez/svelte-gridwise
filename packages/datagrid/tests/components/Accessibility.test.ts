// The grid's ARIA, attribute by attribute, against the values React's markup gives (DataGrid.tsx, Body/Row.tsx,
// Body/Cell.tsx, Header/HeaderCell.tsx, Announcer.tsx). React checks a few of these in its twins (DataGrid, Pagination,
// PinnedRows, RowGrouping, TreeData) and the rest only through axe in e2e/a11y.spec.ts; these pin each one in jsdom.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import { DataGrid, type DataGridProps, type FetchPage, type GridColumnDef } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const getRowId = (r: Person) => r.id;
const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId, ...props });
const rowOf = (id: string) => document.querySelector<HTMLElement>(`[role="row"][data-row-id="${id}"]`)!;
const cellOf = (row: string, col: string) => rowOf(row).querySelector<HTMLElement>(`[role="gridcell"][data-col-id="${col}"]`)!;
const announcer = () => document.querySelector('.dg-sr[role="status"]');

describe('grid element', () => {
  it('is a grid named by the locale, counting every header and data row and every column', () => {
    renderGrid();
    const grid = screen.getByRole('grid', { name: 'Data grid' });
    expect(grid).toHaveAttribute('aria-rowcount', '6');
    expect(grid).toHaveAttribute('aria-colcount', '4');
    expect(grid).not.toHaveAttribute('aria-multiselectable');
    expect(grid).not.toHaveAttribute('aria-busy');
  });

  it("takes its name from a translated locale, and the aria-label prop over both", () => {
    const { unmount } = renderGrid({ locale: { grid: 'Tabla de datos' } });
    expect(screen.getByRole('grid', { name: 'Tabla de datos' })).toBeInTheDocument();
    unmount();
    renderGrid({ locale: { grid: 'Tabla de datos' }, 'aria-label': 'People' });
    expect(screen.getByRole('grid', { name: 'People' })).toBeInTheDocument();
  });

  it('is aria-multiselectable only when several rows can be selected', () => {
    const { unmount } = renderGrid({ selectionMode: 'multiple' });
    expect(screen.getByRole('grid')).toHaveAttribute('aria-multiselectable', 'true');
    unmount();
    renderGrid({ selectionMode: 'single' });
    expect(screen.getByRole('grid')).not.toHaveAttribute('aria-multiselectable');
  });

  it('is aria-busy while a page loads, and not once it has', async () => {
    let resolve!: (rows: Person[]) => void;
    const fetchPage: FetchPage<Person> = () => new Promise((r) => (resolve = (rows) => r({ rows, nextCursor: null })));
    renderGrid({ data: undefined, fetchPage });
    await waitFor(() => expect(screen.getByRole('grid')).toHaveAttribute('aria-busy', 'true'));
    resolve(makePeople(3));
    await waitFor(() => expect(screen.getByRole('grid')).not.toHaveAttribute('aria-busy'));
  });

  it('is a treegrid while grouped, and a grid again when ungrouped', () => {
    const { component } = renderGrid({ initialConfig: { grouping: ['city'] } });
    expect(screen.getByRole('treegrid')).toBeInTheDocument();
    flushSync(() => component.setConfig({ grouping: [] }));
    expect(screen.getByRole('grid')).toBeInTheDocument();
  });
});

describe('rows and cells', () => {
  it('the header row is aria-rowindex 1, data rows count on from 2, and cells and headers carry aria-colindex from 1', () => {
    renderGrid();
    const header = screen.getAllByRole('row')[0]!;
    expect(header).toHaveAttribute('aria-rowindex', '1');
    expect(within(header).getAllByRole('columnheader').map((h) => h.getAttribute('aria-colindex'))).toEqual(['1', '2', '3', '4']);
    expect(rowOf('1')).toHaveAttribute('aria-rowindex', '2');
    expect(rowOf('5')).toHaveAttribute('aria-rowindex', '6');
    expect(within(rowOf('1')).getAllByRole('gridcell').map((c) => c.getAttribute('aria-colindex'))).toEqual(['1', '2', '3', '4']);
  });

  it('rows are aria-selected true or false only when rows can be selected', async () => {
    const { unmount } = renderGrid();
    expect(rowOf('1')).not.toHaveAttribute('aria-selected');
    unmount();
    renderGrid({ selectionMode: 'multiple' });
    expect(rowOf('1')).toHaveAttribute('aria-selected', 'false');
    await fireEvent.click(cellOf('1', 'firstName'));
    expect(rowOf('1')).toHaveAttribute('aria-selected', 'true');
  });

  it('only cells in the selected range are aria-selected', async () => {
    renderGrid();
    expect(document.querySelectorAll('[role="gridcell"][aria-selected]')).toHaveLength(0);
    await fireEvent.mouseDown(cellOf('1', 'firstName'));
    await fireEvent.mouseUp(cellOf('1', 'firstName'));
    await fireEvent.mouseDown(cellOf('2', 'lastName'), { shiftKey: true });
    await fireEvent.mouseUp(cellOf('2', 'lastName'));
    const selected = [...document.querySelectorAll<HTMLElement>('[role="gridcell"][aria-selected]')];
    expect(selected.map((c) => c.getAttribute('aria-selected'))).toEqual(['true', 'true', 'true', 'true']);
  });

  it('a flat grid puts aria-level and aria-expanded on no row', () => {
    renderGrid();
    expect(document.querySelectorAll('[role="row"][aria-level], [role="row"][aria-expanded]')).toHaveLength(0);
  });

  it('tree rows carry aria-level from 1, and aria-expanded only where they have children', async () => {
    interface Item {
      id: string;
      path: string[];
    }
    const items: Item[] = [
      { id: 'cv', path: ['Documents', 'cv.pdf'] },
      { id: 'tax', path: ['Documents', 'Taxes', '2025.pdf'] },
    ];
    const columns: GridColumnDef<Item>[] = [{ accessorKey: 'id', header: 'Id' }];
    render(DataGrid<Item>, { columns, data: items, getRowId: (r: Item) => r.id, treeData: { getDataPath: (r: Item) => r.path, defaultExpanded: -1 } });
    expect(screen.getByRole('treegrid')).toBeInTheDocument();
    const rows = screen.getAllByRole('row').filter((r) => r.hasAttribute('data-row-id'));
    expect(rows.map((r) => `${r.getAttribute('aria-level')}:${r.getAttribute('aria-expanded')}`)).toEqual([
      '1:true', // Documents
      '2:null', // cv.pdf
      '2:true', // Taxes
      '3:null', // 2025.pdf
    ]);
  });

  it('group rows are aria-expanded at level 1 and their data rows at level 2 have no aria-expanded', () => {
    renderGrid({ initialConfig: { grouping: ['city'] }, groupDefaultExpanded: -1 });
    const rows = screen.getAllByRole('row').filter((r) => r.hasAttribute('data-row-id'));
    const paris = rows.find((r) => r.getAttribute('aria-level') === '1' && r.textContent?.includes('Paris'))!;
    expect(paris).toHaveAttribute('aria-expanded', 'true');
    expect(rowOf('1')).toHaveAttribute('aria-level', '2');
    expect(rowOf('1')).not.toHaveAttribute('aria-expanded');
  });
});

describe('live region and landmarks', () => {
  it('the Announcer renders only when something announces: editable columns or row drag', () => {
    const { unmount } = renderGrid();
    expect(announcer()).toBeNull();
    unmount();
    const editable = renderGrid({ columns: [{ accessorKey: 'firstName', header: 'First name', meta: { editable: true } }] });
    expect(announcer()).toHaveAttribute('aria-live', 'polite');
    expect(announcer()).toHaveAttribute('aria-atomic', 'true');
    editable.unmount();
    renderGrid({ rowDrag: true });
    expect(announcer()).not.toBeNull();
  });

  it('a grid with its toolbar, sidebar strip and footer adds no landmark while nothing is open', () => {
    renderGrid({ toolbarControls: { search: true, undoRedo: true, density: true, export: true, shortcuts: true }, sidebar: { filters: true } });
    for (const role of ['region', 'complementary', 'navigation', 'banner', 'main', 'contentinfo', 'form', 'search'] as const) {
      expect(screen.queryAllByRole(role), role).toEqual([]);
    }
  });
});
