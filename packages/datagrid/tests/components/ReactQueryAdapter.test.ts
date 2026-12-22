// Twin of React's ReactQueryAdapter.test.tsx (same file name, as Vue's twin keeps). React's `wrapper` (a QueryClientProvider) becomes
// `setQueryClientContext` while the function runs, which is what Svelte Query's provider does.
import { QueryClient, setQueryClientContext } from '@tanstack/svelte-query';
import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '../renderHook.svelte';
import { createGridInfiniteQuery } from '../../src/svelteQuery.svelte';
import type { FetchPageParams } from '../../src';

describe('useGridInfiniteQuery', () => {
  it('passes each page its pageIndex, also when React Query refetches every page', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const fetchPage = vi.fn(async (p: FetchPageParams) => ({ rows: [{ id: String(p.pageIndex) }], nextCursor: { after: p.pageIndex } }));
    const { result } = renderHook(() => {
      setQueryClientContext(client);
      return createGridInfiniteQuery<{ id: string }>({ queryKey: ['t'], fetchPage });
    });
    await waitFor(() => expect(result.current.dataSource.rows).toHaveLength(1));
    act(() => result.current.dataSource.fetchNextPage());
    await waitFor(() => expect(result.current.dataSource.rows).toHaveLength(2));
    expect(fetchPage.mock.calls.map((c) => c[0].pageIndex)).toEqual([0, 1]);
    // A refetch reloads page 0 then page 1 again, with cursors rebuilt as new objects.
    act(() => result.current.dataSource.retry());
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(4));
    expect(fetchPage.mock.calls.map((c) => c[0].pageIndex)).toEqual([0, 1, 0, 1]);
  });
});
