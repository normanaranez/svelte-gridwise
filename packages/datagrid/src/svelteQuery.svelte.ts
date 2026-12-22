/**
 * Svelte Query adapter (`@gridwise/svelte/svelte-query`): drives the grid's infinite loading with
 * `createInfiniteQuery`, so pages are cached and shared like any other query. React's `@gridwise/react/react-query`
 * (`useGridInfiniteQuery`, renamed by D1). Kept apart so `@tanstack/svelte-query` stays an optional peer.
 */
import { createInfiniteQuery, type QueryKey } from '@tanstack/svelte-query';
import type { ExternalDataSource, FetchPage, FetchPageResult, FilterItem, SortItem } from './types';
import type { DataQuery } from './features/infinite/useInfiniteRows.svelte';
import { stableStringify } from './features/persistence/config';
import { handler, read, type MaybeGetter } from './core/getter';

/** Options for `createGridInfiniteQuery`. */
export interface UseGridInfiniteQueryOptions<TData> {
  /** Base query key. The grid's sort and filters are appended, so each combination is cached separately. */
  queryKey: QueryKey;
  /** Loads one page of rows; the same function the grid's `fetchPage` prop takes. */
  fetchPage: FetchPage<TData>;
  /** Rows per page. @default 100 */
  pageSize?: number;
  /** Svelte Query `staleTime` for the pages. Default: Svelte Query's own default. */
  staleTime?: number;
}

/** What `createGridInfiniteQuery` returns. `dataSource` and `query` are getters, so they stay current. */
export interface GridInfiniteQuery<TData> {
  /** Pass to `<DataGrid dataSource={q.dataSource} />`. */
  readonly dataSource: ExternalDataSource<TData>;
  /** Spread onto `<DataGrid {...q.gridProps} />` so sort/filter changes refetch from page 1. */
  gridProps: {
    onSortChange: (sorting: SortItem[]) => void;
    onFilterChange: (filters: FilterItem[], globalFilter: string) => void;
  };
  /** The sort and filters the current query was made with. */
  readonly query: DataQuery;
}

/**
 * Loads server rows for the grid with Svelte Query's `createInfiniteQuery`. Pass `dataSource` and spread `gridProps`
 * onto `<DataGrid>`. Needs a `QueryClientProvider` above, as React's needs one. Options may be a getter
 * (`() => ({ queryKey: ['people', team], fetchPage })`) so a new key refetches.
 */
export function createGridInfiniteQuery<TData>(options: MaybeGetter<UseGridInfiniteQueryOptions<TData>>): GridInfiniteQuery<TData> {
  let query = $state.raw<DataQuery>({ sorting: [], columnFilters: [], globalFilter: '', grouping: [] });

  // Svelte Query doesn't say which page a cursor is for, so remember it from the page that returned the cursor.
  const pageOfCursor = new Map<string, number>();
  const result = createInfiniteQuery(() => {
    const { queryKey, fetchPage, pageSize = 100, staleTime } = read(options);
    const q = query;
    return {
      queryKey: [...queryKey, q],
      queryFn: async ({ pageParam, signal }: { pageParam: unknown; signal: AbortSignal }): Promise<FetchPageResult<TData>> => {
        const pageIndex = pageParam === undefined ? 0 : (pageOfCursor.get(stableStringify(pageParam)) ?? 0);
        const page = await fetchPage({
          pageParam,
          pageIndex,
          pageSize,
          sorting: q.sorting,
          columnFilters: q.columnFilters,
          globalFilter: q.globalFilter,
          grouping: q.grouping,
          groupKeys: [],
          signal,
        });
        if (page.nextCursor != null) pageOfCursor.set(stableStringify(page.nextCursor), pageIndex + 1);
        return page;
      },
      initialPageParam: undefined as unknown,
      getNextPageParam: (last: FetchPageResult<TData>) => (last.nextCursor === null ? undefined : last.nextCursor),
      ...(staleTime === undefined ? {} : { staleTime }),
    };
  });

  const rows = $derived(result.data?.pages.flatMap((p) => p.rows) ?? []);
  const dataSource = $derived.by<ExternalDataSource<TData>>(() => {
    const pages = result.data?.pages;
    const totalCount = pages?.[pages.length - 1]?.totalCount;
    const hasNextPage = result.hasNextPage;
    const isFetchingNextPage = result.isFetchingNextPage;
    return {
      rows,
      hasNextPage,
      isFetching: result.isFetching,
      isLoading: result.isLoading,
      error: result.error,
      fetchNextPage: () => {
        if (hasNextPage && !isFetchingNextPage) void result.fetchNextPage();
      },
      retry: () => void result.refetch(),
      ...(totalCount === undefined ? {} : { totalCount }),
    };
  });

  return {
    get dataSource() {
      return dataSource;
    },
    gridProps: {
      onSortChange: handler((sorting: SortItem[]) => {
        query = { ...query, sorting };
      }),
      onFilterChange: handler((columnFilters: FilterItem[], globalFilter: string) => {
        query = { ...query, columnFilters, globalFilter };
      }),
    },
    get query() {
      return query;
    },
  };
}
