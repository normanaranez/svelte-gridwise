// createDataGrid on the server: rows render, and nothing fetches, reads storage or starts a timer (React's SSR rules
// for useDataGrid, whose effects never run there). Svelte-only file: React checks these through <DataGrid> (ssr.test).
import { render } from 'svelte/server';
import HeadlessRows from './fixtures/HeadlessRows.svelte';
import type { FetchPageResult, StorageAdapter } from '../../src';

type Person = { id: string; name: string };
const columns = [{ accessorKey: 'name', header: 'Name' }];
const people: Person[] = [
  { id: 'a', name: 'Ada' },
  { id: 'b', name: 'Grace' },
];

describe('createDataGrid on the server', () => {
  it('renders client rows', () => {
    const { body } = render(HeadlessRows<Person>, { props: { options: { columns, data: people, getRowId: (r: Person) => r.id } } });
    expect(body).toContain('data-row-id="b"');
    expect(body).toContain('Grace');
    expect(body).toContain('data-status="success"');
  });

  it('does not fetch server rows, and reports the first page as loading', () => {
    const fetchPage = vi.fn(async (): Promise<FetchPageResult<Person>> => ({ rows: [], nextCursor: null }));
    const { body } = render(HeadlessRows<Person>, { props: { options: { columns, fetchPage, getRowId: (r: Person) => r.id } } });
    expect(fetchPage).not.toHaveBeenCalled();
    expect(body).toContain('data-status="loading"');
  });

  it('does not read or write storage', () => {
    const storage: StorageAdapter = { get: vi.fn(() => null), set: vi.fn(), remove: vi.fn() };
    const { body } = render(HeadlessRows<Person>, {
      props: { options: { columns, data: people, getRowId: (r: Person) => r.id, storage, storageKey: 'ssr' } },
    });
    expect(storage.get).not.toHaveBeenCalled();
    expect(storage.set).not.toHaveBeenCalled();
    expect(body).toContain('data-hydrated="false"');
  });

  it('starts no timers', () => {
    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');
    render(HeadlessRows<Person>, { props: { options: { columns, data: people, getRowId: (r: Person) => r.id } } });
    expect(setTimeoutSpy).not.toHaveBeenCalled();
    setTimeoutSpy.mockRestore();
  });
});
