// Phase 1 spikes S5/S6 (React's twin is ssr.test.ts): the grid renders on the server (svelte/server) without touching the DOM, storage or the network.
import { render } from 'svelte/server';
import { DataGrid } from '../../src/index';
import SnippetTable from './fixtures/SnippetTable.svelte';
import BoundaryTable from '../contracts/fixtures/BoundaryTable.svelte';

type Person = { id: string; name: string; price: number };
const people: Person[] = [
  { id: 'a', name: 'Ada', price: 3 },
  { id: 'b', name: 'Grace', price: 4.5 },
];

describe('server rendering (S5)', () => {
  let fetchSpy: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fetchSpy = vi.fn(() => {
      throw new Error('fetch during SSR');
    });
    vi.stubGlobal('fetch', fetchSpy);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('has no DOM or storage in this environment', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    expect(typeof globalThis.localStorage === 'undefined' || globalThis.localStorage === null).toBe(true);
  });

  it('renders the DataGrid with its rows', () => {
    const { body } = render(DataGrid<Person>, {
      props: {
        columns: [
          { accessorKey: 'name', header: 'Name' },
          { accessorKey: 'price', header: 'Price' },
        ],
        data: people,
        getRowId: (r: Person) => r.id,
      },
    });
    expect(body).toContain('role="grid"');
    expect(body).toContain('data-row-id="b"');
    expect(body).toContain('Grace');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('renders renderSnippet and renderComponent cells through FlexRender', () => {
    const { body } = render(SnippetTable, { props: { rows: people } });
    expect(body).toContain('<strong data-price="">$4.50</strong>');
    expect(body).toContain('<em data-name="">Grace</em>');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  // Svelte renders a boundary's `failed` snippet on the server only when render() gets `transformError` (its default
  // re-throws; SvelteKit passes one when the route has an error page). Pinned both ways (DECISIONS: spike results).
  const throwing = { rows: [{ id: 'a', name: 'Ada', price: 3 }, { id: 'b', name: 'Grace', price: -1 }] };

  it('renders the failed snippet for a throwing cell when render() handles errors (S6)', () => {
    const onerror = vi.fn();
    const { body } = render(BoundaryTable, { props: { ...throwing, onerror }, transformError: (e) => e });
    expect(body).toContain('Ada');
    expect(body).toContain('$3.00');
    expect(body).toContain('<span role="alert">Cell error</span>');
  });

  it('re-throws a cell error by default on the server (S6)', () => {
    // render() is lazy: the output, and so the error, comes when body is read.
    expect(() => render(BoundaryTable, { props: { ...throwing, onerror: vi.fn() } }).body).toThrow('negative price');
  });
});
