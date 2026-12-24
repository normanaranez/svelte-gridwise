// Svelte-only: CSV/Excel export through the toolbar menu, the ref and the cell menu. React covers export through its
// unit tests (export.test.ts, copied) and a few component tests in other files (row grouping, server grouping, pinned
// rows, editing), whose twins land with those groups; the menu itself it checks only in the docs.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type FetchPage, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
  dept: string;
  age: number;
  secret: string;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', dept: 'Sales', age: 30, secret: 'x' },
  { id: 'b', name: 'Bob', dept: 'Tech', age: 40, secret: 'y' },
  { id: 'c', name: 'Cy', dept: 'Sales', age: 50, secret: 'z' },
];
const columns: GridColumnDef<Item>[] = [
  { id: 'who', header: 'Person', columns: [{ accessorKey: 'name', header: 'Name' }, { accessorKey: 'dept', header: 'Department' }] },
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
  { accessorKey: 'secret', header: 'Secret', meta: { exportable: false } },
];

let downloads: { name: string; blob: Blob }[] = [];
beforeEach(() => {
  downloads = [];
  let pending: Blob | null = null;
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn((b: Blob) => ((pending = b), 'blob:x')) });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    downloads.push({ name: this.download, blob: pending! });
  });
});
afterEach(() => vi.restoreAllMocks());

const csvText = async (i = -1) => (await downloads.at(i)!.blob.text()).replace(/^\uFEFF/, '');
const renderGrid = (extra: Partial<DataGridProps<Item>> = {}) =>
  render(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 400, ...extra });
const openMenu = async () => {
  await fireEvent.click(within(screen.getByRole('toolbar')).getByRole('button', { name: /Export/ }));
  return screen.getByRole('dialog', { name: 'Export' });
};

describe('export menu', () => {
  it('the toolbar Export button opens the menu: format and, for client data, All rows only', async () => {
    renderGrid({ toolbarControls: { export: true } });
    const button = within(screen.getByRole('toolbar')).getByRole('button', { name: /Export/ });
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    const menu = await openMenu();
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(within(menu).getByRole('radio', { name: 'Export CSV' })).toBeChecked();
    expect(within(menu).getByRole('radio', { name: 'Export Excel (.xlsx)' })).not.toBeChecked();
    expect(within(menu).getAllByRole('radio', { name: /rows/ }).map((r) => r.closest('label')?.textContent?.trim())).toEqual(['All rows']);
    expect(within(menu).getByRole('radio', { name: 'All rows' })).toBeChecked();
  });

  it('with a selection it also offers Selected rows', async () => {
    renderGrid({ toolbarControls: { export: true }, selectionMode: 'multiple' });
    await fireEvent.click(document.querySelector('[data-row-id="b"] [role="gridcell"][data-col-id="name"]')!);
    const menu = await openMenu();
    expect(within(menu).getAllByRole('radio', { name: /rows/ }).map((r) => r.closest('label')?.textContent?.trim())).toEqual(['Selected rows', 'All rows']);
  });

  it('Export writes a CSV of the rows in display order, with grouped headers and without unexportable columns', async () => {
    const onExport = vi.fn();
    renderGrid({ toolbarControls: { export: true }, onExport, initialConfig: { sorting: [{ id: 'age', desc: true }] } });
    const menu = await openMenu();
    await fireEvent.click(within(menu).getByRole('button', { name: 'Export' }));
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(downloads[0]!.name).toBe('export.csv');
    expect((await csvText()).split('\r\n')).toEqual(['Person,Person,', 'Name,Department,Age', 'Cy,Sales,50', 'Bob,Tech,40', 'Ada,Sales,30']);
    expect(onExport).toHaveBeenCalledWith({ format: 'csv', scope: 'all' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Export' })).toBeNull());
  });
});

describe('ref.exportData', () => {
  it('exports the selected rows, with a file name and without headers', async () => {
    const { component: ref } = renderGrid({ selectionMode: 'multiple' });
    await fireEvent.click(document.querySelector('[data-row-id="c"] [role="gridcell"][data-col-id="name"]')!);
    await ref.exportData({ format: 'csv', scope: 'selected', fileName: 'people', includeHeaders: false });
    expect(downloads.at(-1)!.name).toBe('people.csv');
    expect(await csvText()).toBe('Cy,Sales,50');
  });

  it('exportValue wins over the value, and valueFormatter formats text columns', async () => {
    const cols: GridColumnDef<Item>[] = [
      { accessorKey: 'name', header: 'Name', meta: { valueFormatter: (v) => String(v).toUpperCase() } },
      { accessorKey: 'age', header: 'Age', meta: { dataType: 'number', exportValue: (v) => `${String(v)} yrs` } },
    ];
    const { component: ref } = renderGrid({ columns: cols });
    await ref.exportData({ format: 'csv', includeHeaders: false });
    expect((await csvText()).split('\r\n')).toEqual(['ADA,30 yrs', 'BOB,40 yrs', 'CY,50 yrs']);
  });

  it('a filter narrows the exported rows', async () => {
    const { component: ref } = renderGrid({ initialConfig: { columnFilters: [{ id: 'dept', value: { kind: 'text', op: 'equals', value: 'Tech' } }] } });
    await ref.exportData({ format: 'csv' });
    expect((await csvText()).split('\r\n').slice(2)).toEqual(['Bob,Tech,40']);
  });

  it('xlsx loads the Excel writer and downloads an .xlsx file', async () => {
    const onExport = vi.fn();
    const { component: ref } = renderGrid({ onExport });
    await ref.exportData({ format: 'xlsx', fileName: 'sheet' });
    expect(downloads.at(-1)!.name).toBe('sheet.xlsx');
    expect(downloads.at(-1)!.blob.size).toBeGreaterThan(0);
    expect(onExport).toHaveBeenCalledWith({ format: 'xlsx', fileName: 'sheet', scope: 'all' });
  });
});

describe('server export', () => {
  // Two of the three rows load; the third page waits until the user scrolls (it never does in jsdom).
  const page: FetchPage<Item, number> = async ({ pageParam }) =>
    pageParam === undefined ? { rows: data.slice(0, 2), nextCursor: 1, totalCount: 3 } : new Promise(() => {});

  it('defaults to Loaded rows, and offers All rows only with fetchAllForExport', async () => {
    const first = render(DataGrid<Item>, { columns, fetchPage: page, getRowId: (r: Item) => r.id, height: 400, toolbarControls: { export: true } });
    await waitFor(() => expect(document.querySelector('[data-row-id="a"]')).not.toBeNull());
    let menu = await openMenu();
    expect(within(menu).getAllByRole('radio', { name: /rows/ }).map((r) => r.closest('label')?.textContent?.trim())).toEqual(['Loaded rows']);
    expect(within(menu).getByRole('radio', { name: 'Loaded rows' })).toBeChecked();
    first.unmount();
    render(DataGrid<Item>, { columns, fetchPage: page, fetchAllForExport: async () => data, getRowId: (r: Item) => r.id, height: 400, toolbarControls: { export: true } });
    await waitFor(() => expect(document.querySelector('[data-row-id="a"]')).not.toBeNull());
    menu = await openMenu();
    expect(within(menu).getAllByRole('radio', { name: /rows/ }).map((r) => r.closest('label')?.textContent?.trim())).toEqual(['Loaded rows', 'All rows']);
  });

  it('All rows calls fetchAllForExport with the sort and filters, shows its progress, and Cancel stops the export', async () => {
    const onExport = vi.fn();
    let params: Parameters<NonNullable<DataGridProps<Item>['fetchAllForExport']>>[0] | undefined;
    let resolve: (rows: Item[]) => void = () => {};
    const fetchAllForExport = vi.fn((p: NonNullable<typeof params>) => {
      params = p;
      return new Promise<Item[]>((r) => (resolve = r));
    });
    render(DataGrid<Item>, {
      columns,
      fetchPage: page,
      fetchAllForExport,
      onExport,
      getRowId: (r: Item) => r.id,
      height: 400,
      toolbarControls: { export: true },
      initialConfig: { sorting: [{ id: 'age', desc: false }] },
    });
    await waitFor(() => expect(document.querySelector('[data-row-id="a"]')).not.toBeNull());
    const menu = await openMenu();
    await fireEvent.click(within(menu).getByRole('radio', { name: 'All rows' }));
    await fireEvent.click(within(menu).getByRole('button', { name: 'Export' }));
    expect(params).toMatchObject({ sorting: [{ id: 'age', desc: false }], columnFilters: [], globalFilter: '' });
    flushSync(() => params!.onProgress(1, 3));
    const status = within(menu).getByRole('status');
    expect(status.textContent).toContain('1');
    expect(status.querySelector('progress')).toHaveAttribute('max', '3');
    await fireEvent.click(within(status).getByRole('button', { name: 'Cancel' }));
    expect(params!.signal.aborted).toBe(true);
    resolve(data);
    await new Promise((r) => setTimeout(r, 0));
    expect(downloads).toHaveLength(0);
    expect(onExport).not.toHaveBeenCalled();
  });

  it('All rows exports what fetchAllForExport returns', async () => {
    const { component: ref } = render(DataGrid<Item>, { columns, fetchPage: page, fetchAllForExport: async () => data, getRowId: (r: Item) => r.id, height: 400 });
    await waitFor(() => expect(document.querySelector('[data-row-id="a"]')).not.toBeNull());
    await ref.exportData({ format: 'csv', scope: 'all', includeHeaders: false });
    expect((await csvText()).split('\r\n')).toEqual(['Ada,Sales,30', 'Bob,Tech,40', 'Cy,Sales,50']);
    await ref.exportData({ format: 'csv', includeHeaders: false });
    expect((await csvText()).split('\r\n')).toEqual(['Ada,Sales,30', 'Bob,Tech,40']);
  });
});

describe('cell menu export items', () => {
  it('Export CSV in the cell menu exports the grid', async () => {
    renderGrid({ cellContextMenu: true });
    await fireEvent.contextMenu(document.querySelector('[data-row-id="a"] [role="gridcell"][data-col-id="name"]')!);
    await fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Export CSV' }));
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(downloads[0]!.name).toBe('export.csv');
  });
});

describe('ref.views and export', () => {
  it('applying a view commits at once: an export in the same handler has the view\'s order', async () => {
    const { component: ref } = renderGrid();
    flushSync(() => ref.setConfig({ sorting: [{ id: 'age', desc: true }] }));
    flushSync(() => ref.views.saveAsNew('Oldest first'));
    flushSync(() => ref.setConfig({ sorting: [] }));
    const id = ref.views.state.views[0]!.id;
    // One handler, as an app button would do it: no flush between the action and the export.
    ref.views.apply(id);
    await ref.exportData({ format: 'csv' });
    expect((await csvText()).split('\n').slice(2).map((l) => l.split(',')[0])).toEqual(['Cy', 'Bob', 'Ada']);
  });
});
