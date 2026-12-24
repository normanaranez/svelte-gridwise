// @vitest-environment node
// Twin of React's ssr.test.tsx: `renderToString` becomes `svelte/server`'s `render`.
import { render } from 'svelte/server';
import { DataGrid, localStorageAdapter, themes, type FetchPageResult } from '../../src';
import { flatColumns, groupedColumns, makePeople, type Person } from '../fixtures';

const getRowId = (r: Person) => r.id;

// Server rendering must not touch window/document/localStorage, and must
// produce the grid's skeleton so hydration has something to match.
describe('server rendering', () => {
  it('has no DOM globals in this environment', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders a client-data grid', () => {
    const html = render(DataGrid<Person>, { props: { columns: flatColumns, data: makePeople(50), getRowId, height: 400 } }).body;
    expect(html).toContain('role="grid"');
    expect(html).toContain('First name');
  });

  it('renders grouped columns, selection, theme and RTL', () => {
    const html = render(DataGrid<Person>, {
      props: {
        columns: groupedColumns,
        data: makePeople(10),
        getRowId,
        selectionMode: 'multiple',
        checkboxSelection: true,
        theme: themes.material,
        colorMode: 'dark',
        dir: 'rtl',
        floatingFilters: true,
      },
    }).body;
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('data-dg-mode="dark"');
  });

  it('renders a server-data grid without fetching', () => {
    const fetchPage = vi.fn(async (): Promise<FetchPageResult<Person>> => ({ rows: [], nextCursor: null }));
    const html = render(DataGrid<Person>, { props: { columns: flatColumns, fetchPage, getRowId } }).body;
    expect(html).toContain('role="grid"');
    expect(fetchPage).not.toHaveBeenCalled();
  });

  it('does not touch storage while rendering on the server', () => {
    const html = render(DataGrid<Person>, {
      props: { columns: flatColumns, data: makePeople(5), getRowId, storage: localStorageAdapter('ssr'), storageKey: 'ssr' },
    }).body;
    expect(html).toContain('role="grid"');
  });
});
