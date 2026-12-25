// Svelte-only: public props, column meta and editor contract members that the 0.1.0 audit found implemented but with
// no test of their own (D18). Each test fails if its prop stops doing what its JSDoc says.
import { createRawSnippet } from 'svelte';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import {
  DataGrid,
  materialTheme,
  renderComponent,
  renderSnippet,
  type DataGridProps,
  en,
  type ExternalDataSource,
  type GridColumnDef,
} from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';
import Badge from './fixtures/Badge.svelte';
import ProbeEditor from './fixtures/ProbeEditor.svelte';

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
const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId, ...props });
const root = () => document.querySelector<HTMLElement>('.dg-root')!;
const rowIds = () => [...document.querySelectorAll<HTMLElement>('[data-row-id]')].map((r) => r.dataset.rowId);
const header = (label: string) => screen.getAllByRole('columnheader').find((h) => h.textContent?.trim().startsWith(label))!;
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r(undefined)));

describe('grid size and look', () => {
  it('height is 480px by default, a number in pixels, or any CSS length', async () => {
    const { rerender } = renderGrid();
    expect(root().style.height).toBe('480px');
    await rerender({ height: 300 });
    expect(root().style.height).toBe('300px');
    await rerender({ height: '50vh' });
    expect(root().style.height).toBe('50vh');
  });

  it('theme overrides reach the root as CSS variables, for the colour mode shown', async () => {
    const theme = { light: { accent: '#123456' }, dark: { accent: '#abcdef' } };
    const { rerender } = renderGrid({ theme });
    expect(root().style.getPropertyValue('--dg-accent')).toBe('#123456');
    await rerender({ theme, colorMode: 'dark' });
    expect(root().style.getPropertyValue('--dg-accent')).toBe('#abcdef');
  });

  it('a preset theme names itself on the root', () => {
    renderGrid({ theme: materialTheme });
    expect(root()).toHaveAttribute('data-dg-theme', 'material');
  });

  it('classNames style the root, header, header cells, body, rows, cells and overlay', async () => {
    const classNames = { root: 'c-root', header: 'c-header', headerCell: 'c-hcell', body: 'c-body', row: 'c-row', cell: 'c-cell', overlay: 'c-overlay' };
    const { rerender } = renderGrid({ classNames });
    expect(root()).toHaveClass('c-root');
    const [headerGroup, bodyGroup] = screen.getAllByRole('rowgroup');
    expect(headerGroup).toHaveClass('c-header');
    expect(bodyGroup).toHaveClass('c-body');
    for (const h of screen.getAllByRole('columnheader')) expect(h).toHaveClass('c-hcell');
    for (const r of document.querySelectorAll('.dg-row')) expect(r).toHaveClass('c-row');
    for (const c of screen.getAllByRole('gridcell')) expect(c).toHaveClass('c-cell');
    await rerender({ classNames, data: [] });
    expect(screen.getByText('No rows to show').closest('.c-overlay')).not.toBeNull();
  });
});

describe('columns', () => {
  it('defaultColumn sets the size of columns that do not set their own', () => {
    renderGrid({ defaultColumn: { size: 222 }, columns: [{ accessorKey: 'firstName', header: 'First name' }, { accessorKey: 'age', header: 'Age', size: 90 }] });
    expect(header('First name').style.width).toBe('222px');
    expect(header('Age').style.width).toBe('90px');
  });

  it('meta.movable: false stops a column being picked up', async () => {
    renderGrid({ columns: [{ accessorKey: 'firstName', header: 'First name', meta: { movable: false } }, { accessorKey: 'lastName', header: 'Last name' }] });
    const first = header('First name');
    first.focus();
    await fireEvent.keyDown(first, { key: ' ', code: 'Space' });
    // dnd-kit lifts asynchronously: wait as long as a lift takes before saying nothing lifted (CLAUDE.md).
    await new Promise((r) => setTimeout(r, 50));
    expect(first.style.opacity).toBe('1');
    // The other column still lifts.
    const second = header('Last name');
    second.focus();
    await fireEvent.keyDown(second, { key: ' ', code: 'Space' });
    await waitFor(() => expect(second.style.opacity).toBe('0.5'));
    await fireEvent.keyDown(second, { key: 'Escape', code: 'Escape' });
  });

  it('meta.filterOptions are the set filter values, not the ones in the data', async () => {
    renderGrid({ columns: [{ accessorKey: 'city', header: 'City', meta: { filterType: 'set', filterOptions: ['X', 'Y'] } }] });
    await userEvent.click(screen.getByRole('button', { name: 'Filter City' }));
    const dialog = await screen.findByRole('dialog', { name: 'Filter City' });
    await nextFrame();
    const labels = within(dialog).getAllByRole('checkbox').map((c) => c.closest('label')?.textContent?.trim());
    expect(labels).toEqual(['(Select all)', 'X', 'Y']);
  });

  it('onColumnVisibilityChange gets the visibility when a column is hidden from its menu', async () => {
    const onColumnVisibilityChange = vi.fn();
    renderGrid({ onColumnVisibilityChange });
    await fireEvent.contextMenu(header('Age'));
    await fireEvent.click(screen.getByRole('menuitem', { name: 'Hide column' }));
    expect(onColumnVisibilityChange).toHaveBeenCalledWith(expect.objectContaining({ age: false }));
    expect(screen.queryByRole('columnheader', { name: /^Age/ })).toBeNull();
  });

  it('header and cell renderers take renderSnippet and renderComponent', () => {
    const bold = createRawSnippet((label: () => string) => ({ render: () => `<b>${label()}</b>` }));
    renderGrid({
      columns: [
        { accessorKey: 'firstName', header: () => renderSnippet(bold, 'Given name'), cell: (c) => renderComponent(Badge, { value: c.getValue() }) },
      ],
    });
    expect(header('Given name').querySelector('b')).toHaveTextContent('Given name');
    const marks = [...document.querySelectorAll('[data-badge]')].map((m) => m.textContent);
    expect(marks.slice(0, 2)).toEqual(['First1', 'First2']);
  });
});

describe('client data handled elsewhere', () => {
  const shuffled = (): Person[] => {
    const p = makePeople(3);
    return [p[1]!, p[2]!, p[0]!];
  };

  it('manualSorting keeps the rows in the order given while the sort changes', async () => {
    const onConfigChange = vi.fn();
    const { rerender } = renderGrid({ data: shuffled(), manualSorting: true, onConfigChange });
    await fireEvent.click(header('First name'));
    expect(header('First name')).toHaveAttribute('aria-sort', 'ascending');
    expect(rowIds()).toEqual(['2', '3', '1']);
    // Without it the grid sorts the rows itself.
    await rerender({ manualSorting: false });
    expect(rowIds()).toEqual(['1', '2', '3']);
  });

  it('manualFiltering keeps every row while a filter is set', async () => {
    const { rerender } = renderGrid({ manualFiltering: true, initialConfig: { globalFilter: 'zzz' } });
    expect(rowIds()).toHaveLength(5);
    await rerender({ manualFiltering: false });
    expect(rowIds()).toHaveLength(0);
  });
});

// React's defaults (`core/useDataGrid.ts`: `manualSorting`/`manualFiltering` default to `!!fetchPage || !!dataSource`):
// server data is sorted and filtered by the server, so the grid passes the sort and filters on and shows the rows in the
// order they came back, all of them.
describe('server data sorts and filters on the server by default', () => {
  const shuffled = (): Person[] => {
    const p = makePeople(3);
    return [p[2]!, p[0]!, p[1]!];
  };

  it('fetchPage gets the sort and the filters, and the grid neither re-sorts nor filters its rows', async () => {
    const fetchPage = vi.fn(async () => ({ rows: shuffled(), nextCursor: null }));
    render(DataGrid<Person>, {
      columns: flatColumns,
      fetchPage,
      getRowId,
      initialConfig: { globalFilter: 'zzz', columnFilters: [{ id: 'city', value: { kind: 'set', values: ['Nowhere'] } }] },
    });
    await waitFor(() => expect(rowIds()).toEqual(['3', '1', '2']));
    expect(fetchPage).toHaveBeenLastCalledWith(
      expect.objectContaining({ sorting: [], globalFilter: 'zzz', columnFilters: [{ id: 'city', value: { kind: 'set', values: ['Nowhere'] } }] }),
    );
    await fireEvent.click(header('First name'));
    await waitFor(() => expect(fetchPage).toHaveBeenLastCalledWith(expect.objectContaining({ sorting: [{ id: 'firstName', desc: false }] })));
    await waitFor(() => expect(header('First name')).toHaveAttribute('aria-sort', 'ascending'));
    await waitFor(() => expect(fetchPage.mock.results.length).toBe(2));
    await tick();
    expect(rowIds()).toEqual(['3', '1', '2']);
  });

  it('dataSource rows keep their order under a sort and all show under a filter', async () => {
    const ds: ExternalDataSource<Person> = {
      rows: shuffled(),
      hasNextPage: false,
      isFetching: false,
      isLoading: false,
      error: null,
      fetchNextPage: vi.fn(),
      retry: vi.fn(),
    };
    const onConfigChange = vi.fn();
    render(DataGrid<Person>, { columns: flatColumns, dataSource: ds, getRowId, initialConfig: { globalFilter: 'zzz' }, onConfigChange });
    expect(rowIds()).toEqual(['3', '1', '2']);
    await fireEvent.click(header('First name'));
    expect(header('First name')).toHaveAttribute('aria-sort', 'ascending');
    // The app reads the sort from the config and queries its server with it.
    expect(onConfigChange).toHaveBeenLastCalledWith(expect.objectContaining({ sorting: [{ id: 'firstName', desc: false }] }), expect.anything());
    expect(rowIds()).toEqual(['3', '1', '2']);
  });

  it('manualSorting: false and manualFiltering: false hand both back to the grid', async () => {
    const fetchPage = vi.fn(async () => ({ rows: shuffled(), nextCursor: null }));
    render(DataGrid<Person>, { columns: flatColumns, fetchPage, getRowId, manualSorting: false, manualFiltering: false });
    await waitFor(() => expect(rowIds()).toEqual(['3', '1', '2']));
    await fireEvent.click(header('First name'));
    await waitFor(() => expect(rowIds()).toEqual(['1', '2', '3']));
  });
});

describe('dataSource', () => {
  const source = (over: Partial<ExternalDataSource<Person>> = {}): ExternalDataSource<Person> => ({
    rows: makePeople(3),
    hasNextPage: false,
    isFetching: false,
    isLoading: false,
    error: null,
    fetchNextPage: vi.fn(),
    retry: vi.fn(),
    ...over,
  });

  it('renders the rows it holds', () => {
    render(DataGrid<Person>, { columns: flatColumns, dataSource: source(), getRowId });
    expect(rowIds()).toEqual(['1', '2', '3']);
  });

  it('asks for the next page when its last rows render', async () => {
    const ds = source({ hasNextPage: true });
    render(DataGrid<Person>, { columns: flatColumns, dataSource: ds, getRowId });
    await waitFor(() => expect(ds.fetchNextPage).toHaveBeenCalled());
  });

  it('shows its error with Retry, which calls retry', async () => {
    const ds = source({ rows: [], error: new Error('Server down') });
    render(DataGrid<Person>, { columns: flatColumns, dataSource: ds, getRowId });
    expect(screen.getByRole('alert')).toHaveTextContent('Server down');
    await fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(ds.retry).toHaveBeenCalledTimes(1);
  });

  it('shows the loading state while it loads', () => {
    render(DataGrid<Person>, { columns: flatColumns, dataSource: source({ rows: [], isLoading: true }), getRowId, loadingState: 'Fetching people…' });
    expect(screen.getByText('Fetching people…')).toBeInTheDocument();
  });
});

describe('loading and error states', () => {
  const pending = () => new Promise<never>(() => undefined);

  it('loadingState replaces the skeleton while the first page loads, as a string or a snippet', async () => {
    const { unmount } = render(DataGrid<Person>, { columns: flatColumns, getRowId, fetchPage: pending, loadingState: 'Fetching…' });
    expect(await screen.findByText('Fetching…')).toBeInTheDocument();
    expect(document.querySelector('.dg-skeleton')).toBeNull();
    unmount();
    const snippet = createRawSnippet(() => ({ render: () => '<em>Loading people</em>' }));
    render(DataGrid<Person>, { columns: flatColumns, getRowId, fetchPage: pending, loadingState: snippet });
    expect((await screen.findByText('Loading people')).tagName).toBe('EM');
  });

  it('without loadingState the first page shows skeleton rows', async () => {
    render(DataGrid<Person>, { columns: flatColumns, getRowId, fetchPage: pending });
    // 8 rows of one skeleton bar per column (4 columns).
    await waitFor(() => expect(document.querySelectorAll('.dg-skeleton')).toHaveLength(8 * 4));
  });

  // React's `SkeletonRow` (`components/Body/Row.tsx`): while more server rows load, `LOADING_MORE_ROWS` (3) busy rows
  // follow the loaded ones, one skeleton bar per column (at most 12), numbered on from the last row.
  const loadingMoreRows = () => [...document.querySelectorAll<HTMLElement>('[role="row"][aria-busy="true"]')];
  it('skeleton rows follow the loaded rows while more rows load', async () => {
    const ds: ExternalDataSource<Person> = {
      rows: makePeople(3),
      hasNextPage: true,
      isFetching: true,
      isLoading: false,
      error: null,
      fetchNextPage: vi.fn(),
      retry: vi.fn(),
    };
    const { rerender } = render(DataGrid<Person>, { columns: flatColumns, dataSource: ds, getRowId });
    expect(rowIds()).toEqual(['1', '2', '3']);
    const skeletons = loadingMoreRows();
    expect(skeletons).toHaveLength(3);
    // After the header row (1) and the three loaded rows.
    expect(skeletons.map((r) => r.getAttribute('aria-rowindex'))).toEqual(['5', '6', '7']);
    for (const r of skeletons) {
      expect(r.querySelectorAll('.dg-cell > .dg-skeleton')).toHaveLength(4);
      expect(r).not.toHaveAttribute('data-row-id');
    }
    // Done fetching (or nothing more to fetch): no skeleton rows.
    await rerender({ dataSource: { ...ds, isFetching: false } });
    expect(loadingMoreRows()).toHaveLength(0);
    await rerender({ dataSource: { ...ds, hasNextPage: false } });
    expect(loadingMoreRows()).toHaveLength(0);
  });

  it('fetchPage shows the skeleton rows and "Loading more" while its next page loads', async () => {
    const fetchPage = vi.fn((p: { pageParam: unknown }) =>
      p.pageParam === undefined ? Promise.resolve({ rows: makePeople(3), nextCursor: 1 }) : new Promise<never>(() => undefined),
    );
    render(DataGrid<Person>, { columns: flatColumns, fetchPage, getRowId, height: 400 });
    // The first page's rows reach the end of the window, so the next page is asked for at once.
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(loadingMoreRows()).toHaveLength(3));
    expect(rowIds()).toEqual(['1', '2', '3']);
    expect(screen.getByText(en.loadingMore)).toBeInTheDocument();
  });

  it('the first-page skeleton draws at most 12 columns', async () => {
    interface Wide {
      id: string;
    }
    const wide: GridColumnDef<Wide>[] = Array.from({ length: 14 }, (_, i) => ({ id: `c${i}`, accessorFn: () => i, header: `C${i}` }));
    render(DataGrid<Wide>, { columns: wide, getRowId: (r: Wide) => r.id, fetchPage: pending });
    await waitFor(() => expect(document.querySelectorAll('.dg-skeleton')).toHaveLength(8 * 12));
  });

  it('an error after rows loaded shows below them, with Retry, and keeps the rows', async () => {
    const fetchPage = vi.fn((p: { pageParam: unknown }) =>
      p.pageParam === undefined ? Promise.resolve({ rows: makePeople(3), nextCursor: 1 }) : Promise.reject(new Error('Page 2 failed')),
    );
    render(DataGrid<Person>, { columns: flatColumns, fetchPage, getRowId, height: 400 });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Page 2 failed');
    expect(rowIds()).toEqual(['1', '2', '3']);
    // Below the rows: after the last row in document order.
    const lastRow = document.querySelector('[role="row"][data-row-id="3"]')!;
    expect(lastRow.compareDocumentPosition(alert) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(alert).getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('the footer counts the rows and, with a selection, the selected rows', async () => {
    render(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId, selectionMode: 'multiple' });
    // React's status footer: the polite live region at the foot of the root.
    const footer = () => document.querySelector<HTMLElement>('.dg-root > [aria-live="polite"]')!;
    expect(footer().textContent).toMatch(/\b5\b/);
    expect(footer()).not.toHaveTextContent(en.rowsSelected(1));
    await fireEvent.click(screen.getAllByRole('checkbox', { name: en.selectRow })[0]!);
    expect(footer()).toHaveTextContent(en.rowsSelected(1));
  });

  it('errorState gets the error and a retry that fetches again', async () => {
    const fetchPage = vi.fn().mockRejectedValueOnce(new Error('Nope')).mockResolvedValue({ rows: makePeople(2), nextCursor: null });
    const errorState = createRawSnippet((error: () => unknown, retry: () => () => void) => ({
      render: () => `<div><span data-err>${(error() as Error).message}</span><button type="button">Again</button></div>`,
      setup: (el) => {
        el.querySelector('button')!.addEventListener('click', () => retry()());
      },
    }));
    render(DataGrid<Person>, { columns: flatColumns, getRowId, fetchPage, errorState });
    expect(await screen.findByText('Nope')).toHaveAttribute('data-err');
    await fireEvent.click(screen.getByRole('button', { name: 'Again' }));
    await waitFor(() => expect(rowIds()).toEqual(['1', '2']));
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });
});

describe('controlled config', () => {
  it('the config prop is what the grid shows; changes are reported, not applied', async () => {
    const onConfigChange = vi.fn();
    // A whole config, as an app keeps it: the one an uncontrolled grid starts with.
    const first = renderGrid();
    const config = { ...first.component.getConfig(), density: 'compact' as const };
    first.unmount();
    renderGrid({ config, onConfigChange, toolbarControls: { density: true } });
    expect(root()).toHaveAttribute('data-dg-density', 'compact');
    await fireEvent.change(screen.getByRole('combobox', { name: 'Density' }), { target: { value: 'comfortable' } });
    expect(onConfigChange).toHaveBeenCalledWith(expect.objectContaining({ density: 'comfortable' }), expect.anything());
    expect(root()).toHaveAttribute('data-dg-density', 'compact');
  });
});

describe('ref.focus', () => {
  it('moves keyboard focus to the grid', () => {
    const { component } = renderGrid();
    component.focus();
    expect(screen.getByRole('grid')).toHaveFocus();
  });
});

describe('virtualization options', () => {
  const windowSize = async (props: Partial<DataGridProps<Person>>) => {
    const { unmount } = render(DataGrid<Person>, { columns: flatColumns, data: makePeople(1000), getRowId, ...props });
    await tick();
    const n = rowIds().length;
    unmount();
    return n;
  };

  it('overscan renders more rows outside the window', async () => {
    expect(await windowSize({ overscan: 20 })).toBeGreaterThan(await windowSize({ overscan: 0 }));
  });

  it('columnOverscan renders more columns outside the window', async () => {
    const many: GridColumnDef<Person>[] = Array.from({ length: 60 }, (_, i) => ({ id: `c${i}`, header: `C${i}`, accessorFn: (r: Person) => r.id, size: 100 }));
    const cols = async (columnOverscan: number) => {
      const { unmount } = render(DataGrid<Person>, { columns: many, data: makePeople(3), getRowId, columnOverscan, width: 400 });
      await tick();
      const n = document.querySelectorAll('[data-row-id="1"] [role="gridcell"]').length;
      unmount();
      return n;
    };
    expect(await cols(10)).toBeGreaterThan(await cols(0));
  });

  it('dynamicRowHeight lets rows grow instead of fixing their height', async () => {
    const { rerender } = renderGrid({ rowHeight: 40 });
    const row = () => document.querySelector<HTMLElement>('[data-row-id="1"]')!;
    const cells = () => row().querySelector<HTMLElement>(':scope > .flex')!;
    expect(row().style.height).toBe('40px');
    expect(cells().style.height).toBe('40px');
    await rerender({ dynamicRowHeight: true });
    expect(row().style.height).toBe('');
    // The cells keep the row height as a minimum and may grow past it.
    expect(cells().style.height).toBe('');
    expect(cells().style.minHeight).toBe('40px');
  });
});

describe('custom editors (CellEditorProps)', () => {
  interface Item {
    id: string;
    name: string;
    status: string;
  }
  const items: Item[] = [{ id: 'a', name: 'Ada', status: 'open' }];
  const columns: GridColumnDef<Item>[] = [
    { accessorKey: 'name', header: 'Name' },
    {
      accessorKey: 'status',
      header: 'Status',
      meta: {
        editable: true,
        editor: ProbeEditor,
        editorOptions: [{ label: 'Open', value: 'open' }, { label: 'Done', value: 'done' }],
        validate: (v) => (v === 'changed' ? 'Not allowed' : null),
      },
    },
  ];
  const probe = (what: string) => document.querySelector(`[data-probe="${what}"]`)?.textContent;
  const cell = () => document.querySelector<HTMLElement>('[data-row-id="a"] [data-col-id="status"]')!;
  async function setup(onCellEdit = vi.fn()) {
    render(DataGrid<Item>, { columns, data: items, getRowId: (r: Item) => r.id, onCellEdit });
    await fireEvent.mouseDown(cell());
    await fireEvent.mouseUp(cell());
    return onCellEdit;
  }
  const grid = () => screen.getByRole('grid');

  it('gets the source row, the column id and the editor options', async () => {
    await setup();
    await fireEvent.keyDown(grid(), { key: 'Enter' });
    expect(await screen.findByRole('button', { name: 'Edit Status' })).toBeInTheDocument();
    expect(probe('row')).toBe('Ada');
    expect(document.querySelector('[data-probe-editor]')).toHaveAttribute('data-col', 'status');
    expect(probe('options')).toBe('Open,Done');
  });

  it('gets the typed character as initialText', async () => {
    await setup();
    await fireEvent.keyDown(grid(), { key: 'x' });
    await screen.findByRole('button', { name: 'Edit Status' });
    expect(probe('initial')).toBe('x');
  });

  it('onCancel drops the draft and closes the editor', async () => {
    const onCellEdit = await setup();
    await fireEvent.keyDown(grid(), { key: 'Enter' });
    await fireEvent.click(await screen.findByRole('button', { name: 'Edit Status' }));
    await fireEvent.click(screen.getByRole('button', { name: 'cancel' }));
    expect(document.querySelector('[data-probe-editor]')).toBeNull();
    expect(onCellEdit).not.toHaveBeenCalled();
    expect(cell()).toHaveTextContent('open');
  });

  it('gets the validation error after a failed commit', async () => {
    const onCellEdit = await setup();
    await fireEvent.keyDown(grid(), { key: 'Enter' });
    await fireEvent.click(await screen.findByRole('button', { name: 'Edit Status' }));
    await fireEvent.click(screen.getByRole('button', { name: 'commit' }));
    await waitFor(() => expect(probe('error')).toBe('Not allowed'));
    expect(onCellEdit).not.toHaveBeenCalled();
  });
});

describe('keyboard: the arrow keys the README lists', () => {
  // Columns firstName, lastName, age, city; rows 1–5.
  const cellOf = (row: string, col: string) => document.querySelector<HTMLElement>(`[data-row-id="${row}"] [role="gridcell"][data-col-id="${col}"]`)!;
  const gridEl = () => screen.getByRole('grid');
  async function start(row: string, col: string, props: Partial<DataGridProps<Person>> = {}) {
    renderGrid(props);
    await fireEvent.mouseDown(cellOf(row, col));
    await fireEvent.mouseUp(cellOf(row, col));
  }
  const press = (key: string, init: Partial<KeyboardEventInit> = {}) => fireEvent.keyDown(gridEl(), { key, ...init });
  const selected = () =>
    [...document.querySelectorAll<HTMLElement>('[role="gridcell"][aria-selected="true"]')].map(
      (c) => `${c.closest<HTMLElement>('[data-row-id]')!.dataset.rowId}.${c.dataset.colId}`,
    );

  it('ArrowUp, ArrowLeft and ArrowRight move the focused cell', async () => {
    await start('3', 'lastName');
    await press('ArrowUp');
    await waitFor(() => expect(cellOf('2', 'lastName')).toHaveFocus());
    await press('ArrowLeft');
    await waitFor(() => expect(cellOf('2', 'firstName')).toHaveFocus());
    await press('ArrowRight');
    await press('ArrowRight');
    await waitFor(() => expect(cellOf('2', 'age')).toHaveFocus());
  });

  it('Shift+ArrowUp and Shift+ArrowLeft extend the range', async () => {
    await start('3', 'age');
    await press('ArrowUp', { shiftKey: true });
    await press('ArrowLeft', { shiftKey: true });
    expect(selected().sort()).toEqual(['2.age', '2.lastName', '3.age', '3.lastName']);
  });
});
