/** Server pages loaded on demand (React's `useInfiniteRows`). */
import { untrack } from 'svelte';
import type { FetchPage, FilterItem, SortItem } from '../../types';
import { sameCursor, stableStringify } from '../persistence/config';
import { read, type MaybeGetter } from '../../core/getter';

export interface DataQuery {
  sorting: SortItem[];
  columnFilters: FilterItem[];
  globalFilter: string;
  grouping: string[];
}

const EMPTY_KEYS: string[] = [];

export type InfiniteStatus = 'idle' | 'loading' | 'loadingMore' | 'error' | 'success';

export interface InfiniteRowsState<TData> {
  rows: TData[];
  status: InfiniteStatus;
  error: unknown;
  hasNextPage: boolean;
  totalCount: number | undefined;
  /** Number of pages loaded so far. */
  pageCount: number;
}

export interface InfiniteRowsApi<TData> extends Readonly<InfiniteRowsState<TData>> {
  fetchNextPage: () => void;
  retry: () => void;
  refresh: () => void;
  readonly isFetching: boolean;
}

export interface InfiniteRowsOptions<TData> {
  fetchPage: FetchPage<TData> | undefined;
  pageSize: number;
  query: DataQuery;
  /** When false, nothing is fetched and the status stays 'idle'. Default true. */
  enabled?: boolean;
  /** Passed to `fetchPage` as `groupKeys`. Default []. */
  groupKeys?: string[];
  /** The error text when an empty page's `nextCursor` doesn't move (`locale.serverCursorStuck`). */
  stuckCursorMessage: string;
  /** Pagination: load only this page, replacing the rows, instead of appending pages as the user scrolls. */
  paged?: { pageIndex: number };
}

/**
 * Loads pages from `fetchPage` on demand. Only one request is in flight at a
 * time; when the query (sort/filter/search) changes the in-flight request is
 * aborted and loading restarts from the first page.
 */
export function useInfiniteRows<TData>(options: MaybeGetter<InfiniteRowsOptions<TData>>): InfiniteRowsApi<TData> {
  // One derived per input, so the load effect re-runs only for the inputs React lists as its deps.
  const fetchPage = $derived.by(() => {
    const o = read(options);
    return (o.enabled ?? true) ? o.fetchPage : undefined;
  });
  const pageSize = $derived(read(options).pageSize);
  const queryKey = $derived(stableStringify(read(options).query));
  const pagedIndex = $derived(read(options).paged?.pageIndex);

  // React's `useState` initial value, taken from the current options until the first load sets the state (reading
  // options while the function runs would be an eager read). Effects don't run on the server, which renders this.
  let stored = $state.raw<InfiniteRowsState<TData> | undefined>(undefined);
  const state: InfiniteRowsState<TData> = $derived(
    stored ?? {
      rows: [],
      status: fetchPage ? 'loading' : 'idle',
      error: null,
      hasNextPage: !!fetchPage,
      totalCount: undefined,
      pageCount: 0,
    },
  );
  const setState = (fn: (s: InfiniteRowsState<TData>) => InfiniteRowsState<TData>) => {
    stored = fn(untrack(() => state));
  };

  let cursor: unknown;
  let inFlight: AbortController | null = null;
  let generation = 0;
  // Pagination: the cursor that leads to each page, learnt from the page before it.
  const cursors = new Map<number, unknown>();
  // A new query starts over: the cursors learnt for the old one lead elsewhere. Cursors belong to one query and one
  // page size: with another page size they point into the wrong rows. (React checks this while rendering; the
  // cursors are only read by `load`, so it checks there.)
  let lastQuery: string | undefined;
  const dropStaleCursors = () => {
    const current = `${queryKey}|${pageSize}`;
    if (lastQuery !== undefined && lastQuery !== current) cursors.clear();
    lastQuery = current;
  };

  const load = (first: boolean) =>
    untrack(() => {
      const fetcher = fetchPage;
      if (!fetcher) return;
      if (inFlight && !first) return; // prevent duplicate requests
      dropStaleCursors();
      inFlight?.abort();
      const controller = new AbortController();
      inFlight = controller;
      const paged = pagedIndex;
      const gen = first ? ++generation : generation;
      if (first) cursor = undefined;
      if (paged !== undefined) cursor = cursors.get(paged);
      const index = paged ?? (first ? 0 : state.pageCount);
      setState((s) =>
        first
          ? // A new page keeps the known total, so the pager doesn't lose "of 3" and its Last button while it loads.
            { rows: [], status: 'loading', error: null, hasNextPage: true, totalCount: paged !== undefined ? s.totalCount : undefined, pageCount: 0 }
          : { ...s, status: 'loadingMore', error: null },
      );
      const o = read(options);
      const q = o.query;
      const asked = cursor;
      fetcher({
        pageParam: asked,
        pageIndex: index,
        pageSize,
        sorting: q.sorting,
        columnFilters: q.columnFilters,
        globalFilter: q.globalFilter,
        grouping: q.grouping,
        groupKeys: o.groupKeys ?? EMPTY_KEYS,
        signal: controller.signal,
      }).then(
        (result) => {
          if (controller.signal.aborted || gen !== generation) return;
          inFlight = null;
          // An empty page that points back at itself would be requested forever: show it as a failed load.
          if (paged !== undefined && result.nextCursor != null) cursors.set(paged + 1, result.nextCursor);
          if (paged === undefined && !first && !result.rows.length && result.nextCursor != null && sameCursor(result.nextCursor, asked)) {
            const message = untrack(() => read(options).stuckCursorMessage);
            setState((s) => ({ ...s, status: 'error', error: new Error(message) }));
            return;
          }
          cursor = result.nextCursor ?? undefined;
          const hasNextPage = result.nextCursor !== null && result.nextCursor !== undefined;
          setState((s) => ({
            rows: s.rows.concat(result.rows),
            status: 'success',
            error: null,
            hasNextPage,
            totalCount: result.totalCount ?? s.totalCount,
            pageCount: s.pageCount + 1,
          }));
        },
        (error: unknown) => {
          if (controller.signal.aborted || gen !== generation) return;
          inFlight = null;
          setState((s) => ({ ...s, status: 'error', error }));
        },
      );
    });

  // First page, and a fresh first page whenever the query changes (with pagination, the page shown).
  $effect(() => {
    void queryKey;
    void pageSize;
    void pagedIndex;
    if (!fetchPage) return;
    load(true);
    return () => {
      inFlight?.abort();
      inFlight = null;
    };
  });

  const fetchNextPage = () => {
    const s = untrack(() => state);
    // Pages replace each other; the body's "near the end" check must not append the next one.
    if (untrack(() => pagedIndex) !== undefined || !s.hasNextPage || s.status === 'error' || inFlight) return;
    load(false);
  };

  return {
    get rows() {
      return state.rows;
    },
    get status() {
      return state.status;
    },
    get error() {
      return state.error;
    },
    get hasNextPage() {
      return state.hasNextPage;
    },
    get totalCount() {
      return state.totalCount;
    },
    get pageCount() {
      return state.pageCount;
    },
    get isFetching() {
      return state.status === 'loading' || state.status === 'loadingMore';
    },
    fetchNextPage,
    retry: () => load(untrack(() => state.pageCount) === 0),
    refresh: () => load(true),
  };
}

/** True when the last rendered row is within `threshold` rows of the end. */
export function isNearEnd(lastVisibleIndex: number, rowCount: number, threshold: number): boolean {
  return rowCount === 0 || lastVisibleIndex >= rowCount - 1 - threshold;
}
