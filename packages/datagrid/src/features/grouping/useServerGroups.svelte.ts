/**
 * Lazy server-side grouping (React's `useServerGroups`).
 *
 * The cache is mutated in place outside Svelte's reactivity, as React keeps it in a ref; `version` says when it changed
 * (React's `useReducer` bump). React returns `null` from the hook while grouping is off; a Svelte function runs once,
 * so this returns a box whose `current` is that value (Vue returns a ref the same way).
 */
import { untrack } from 'svelte';
import type { ExpandedState } from '@tanstack/svelte-table';
import type { FetchGroups, FetchPage, GroupResult } from '../../types';
import type { DataQuery, InfiniteStatus } from '../infinite/useInfiniteRows.svelte';
import { sameCursor, stableStringify } from '../persistence/config';
import { read, type MaybeGetter } from '../../core/getter';
import {
  buildServerTree,
  emptyCache,
  groupPathKey,
  isServerGroupOpen,
  isServerNode,
  TOP_LEVEL_KEY,
  type PageState,
  type ServerGroupCache,
  type ServerNode,
} from '@gridwise/core';

/** At most this many group/row requests run at once. */
export const MAX_IN_FLIGHT = 6;

type Node<TData> = TData | ServerNode;

export interface ServerGroupsApi<TData> {
  tree: { roots: Array<Node<TData>>; children: Map<Node<TData>, Array<Node<TData>>> };
  /** Status of the top level. */
  status: InfiniteStatus;
  error: unknown;
  /** Σ top-level group counts, once every top-level group is loaded. */
  totalCount: number | undefined;
  isFetching: boolean;
  topGroups: GroupResult[];
  /** Loaded rows under a group path, or every loaded row. */
  loadedRows: (path?: string[]) => TData[];
  /** Loads the next page (or retries) for a 'more' node. */
  loadMore: (node: ServerNode) => void;
  /** Retries a 'more' node, or reloads everything. */
  retry: (node?: ServerNode) => void;
}

export interface UseServerGroupsOptions<TData> {
  enabled: boolean;
  fetchGroups: FetchGroups | undefined;
  fetchPage: FetchPage<TData> | undefined;
  grouping: string[];
  query: DataQuery;
  pageSize: number;
  defaultExpanded: number;
  expanded: ExpandedState;
  setExpanded: (updater: ExpandedState | ((prev: ExpandedState) => ExpandedState)) => void;
  /** The error text when an empty page's `nextCursor` doesn't move (`locale.serverCursorStuck`). */
  stuckCursorMessage: string;
}

/** What `useServerGroups` returns: React's return value, `null` while grouping is off. */
export interface ServerGroupsBox<TData> {
  readonly current: ServerGroupsApi<TData> | null;
}

interface Request {
  target: 'groups' | 'rows';
  path: string[];
  append: boolean;
}

function listOf(value: unknown, fn: string, field: string): unknown[] {
  if (Array.isArray(value)) return value;
  throw new TypeError(`${fn}: no ${field} array`);
}

const requestKey = (r: Pick<Request, 'target' | 'path'>) => `${r.target}:${groupPathKey(r.path)}`;

/**
 * Lazy server-side grouping: one level of groups per request (`fetchGroups`), and the rows of a
 * last-level group through `fetchPage` with its `groupKeys`. Requests are queued (6 at most in
 * flight, one per level); a query or grouping change aborts them all and ignores late responses.
 */
export function useServerGroups<TData>(options: MaybeGetter<UseServerGroupsOptions<TData>>): ServerGroupsBox<TData> {
  // One derived per input that an effect or derived depends on (React's deps).
  const enabled = $derived(read(options).enabled);
  const grouping = $derived(read(options).grouping);
  const depth = $derived(grouping.length);
  const expanded = $derived(read(options).expanded);
  const defaultExpanded = $derived(read(options).defaultExpanded);
  // Compared by value: an equal query with a new identity must not reload.
  const queryKey = $derived(stableStringify(read(options).query));

  let version = $state(0);
  // Untracked: a caller's effect that loads (a group's placeholder row on mount) must not subscribe to `version`.
  const bump = () => untrack(() => version++);

  let cacheRef: { key: string; cache: ServerGroupCache<TData> } = { key: '', cache: emptyCache() };
  let generation = 0;
  const controllers = new Map<string, AbortController>();
  let queue: Request[] = [];

  const stateOf = (r: Pick<Request, 'target' | 'path'>): PageState<unknown> | undefined => {
    const { cache } = cacheRef;
    const k = groupPathKey(r.path);
    return (r.target === 'groups' ? cache.levels.get(k) : cache.leaves.get(k)) as PageState<unknown> | undefined;
  };
  const setStateOf = (r: Pick<Request, 'target' | 'path'>, next: PageState<unknown>) => {
    const { cache } = cacheRef;
    const k = groupPathKey(r.path);
    if (r.target === 'groups') cache.levels.set(k, next as PageState<GroupResult>);
    else cache.leaves.set(k, next as PageState<TData>);
  };

  const run = (req: Request): void =>
    untrack(() => {
      const key = requestKey(req);
      if (controllers.has(key)) return;
      if (controllers.size >= MAX_IN_FLIGHT) {
        if (!queue.some((q) => requestKey(q) === key)) queue.push(req);
        return;
      }
      // React's `latest` ref: the options as they are now.
      const { fetchGroups, fetchPage, query: q, pageSize: size } = read(options);
      const prev = stateOf(req);
      const pageParam = req.append ? prev?.nextCursor : undefined;
      const controller = new AbortController();
      controllers.set(key, controller);
      const gen = generation;
      setStateOf(req, {
        items: req.append ? (prev?.items ?? []) : [],
        nextCursor: prev?.nextCursor,
        hasMore: false,
        status: 'loading',
        error: undefined,
        pages: req.append ? (prev?.pages ?? 0) : 0,
      });
      bump();

      const base = {
        pageParam: pageParam ?? undefined,
        pageIndex: req.append ? (prev?.pages ?? 0) : 0,
        pageSize: size,
        sorting: q.sorting,
        columnFilters: q.columnFilters,
        globalFilter: q.globalFilter,
        grouping: q.grouping,
        groupKeys: req.path,
        signal: controller.signal,
      };
      // A result without its list is an error (with Retry), not a crash deep inside the row model.
      const promise: Promise<{ items: unknown[]; nextCursor: unknown }> =
        req.target === 'groups'
          ? fetchGroups!(base).then((r) => ({ items: listOf(r?.groups, 'fetchGroups', 'groups'), nextCursor: r.nextCursor }))
          : fetchPage!(base).then((r) => ({ items: listOf(r?.rows, 'fetchPage', 'rows'), nextCursor: r.nextCursor }));
      let followUp = false;

      promise
        .then(
          (res) => {
            if (gen !== generation) return;
            const before = stateOf(req);
            // An empty page that points back at itself would be requested forever: show it as a failed load.
            if (req.append && !res.items.length && res.nextCursor != null && sameCursor(res.nextCursor, pageParam)) {
              const error = new Error(untrack(() => read(options).stuckCursorMessage));
              setStateOf(req, { ...(before ?? { items: [], nextCursor: undefined, hasMore: false }), status: 'error', error });
              return;
            }
            setStateOf(req, {
              items: req.append ? [...(before?.items ?? []), ...res.items] : res.items,
              nextCursor: res.nextCursor,
              hasMore: res.nextCursor !== null && res.nextCursor !== undefined,
              status: 'success',
              error: undefined,
              pages: (before?.pages ?? 0) + 1,
            });
            // The top level only shows once it has groups, so its "more" row never renders to ask for the next page.
            followUp = req.target === 'groups' && !req.path.length && !stateOf(req)!.items.length && stateOf(req)!.hasMore;
          },
          (error: unknown) => {
            if (gen !== generation || controller.signal.aborted) return;
            const before = stateOf(req);
            setStateOf(req, { ...(before ?? { items: [], nextCursor: undefined, hasMore: false }), status: 'error', error });
          },
        )
        .finally(() => {
          if (gen !== generation) return;
          controllers.delete(key);
          bump();
          if (followUp) run({ ...req, append: true });
          const next = queue.shift();
          if (next) run(next);
        });
    });

  const reset = () =>
    untrack(() => {
      generation++;
      for (const c of controllers.values()) c.abort();
      controllers.clear();
      queue = [];
      cacheRef = { key: queryKey, cache: emptyCache() };
      bump();
    });

  // A query or grouping change: start over (open groups stay open and reload). Effects never run on the server, which
  // renders the loading state.
  $effect(() => {
    const on = enabled;
    void queryKey;
    untrack(() => {
      // Turning grouping off stops its requests too, or queued ones would keep loading groups nobody sees.
      if (!on) {
        if (controllers.size || queue.length) reset();
        return;
      }
      reset();
      run({ target: 'groups', path: [], append: false });
    });
  });

  $effect(() => () => {
    generation++;
    for (const c of controllers.values()) c.abort();
  });

  const current = $derived.by(() => {
    void version;
    return cacheRef.key === queryKey;
  });
  const tree = $derived.by(() => {
    void version;
    const cache = current ? cacheRef.cache : emptyCache<TData>();
    const open = expanded;
    const levels = depth;
    const isExpanded = (id: string, path: string[]) => isServerGroupOpen(open, id, path, levels);
    const built = buildServerTree(cache, grouping, isExpanded);
    // The top level shows the grid's own loading / error / empty states until it has groups.
    if (!cache.levels.get(TOP_LEVEL_KEY)?.items?.length) built.roots = [];
    return built;
  });

  // Opened groups load when their placeholder row renders (GroupStatusRow), so only what is on screen is fetched.

  // groupDefaultExpanded: open groups above that depth once per id; never a last-level group.
  const seen = new Set<string>();
  $effect(() => {
    const on = enabled;
    const levelsOpen = defaultExpanded;
    const levels = depth;
    const t = tree;
    untrack(() => {
      if (!on || !levelsOpen) return;
      const limit = Math.min(levelsOpen < 0 ? Infinity : levelsOpen, levels - 1);
      const open: Record<string, boolean> = {};
      let any = false;
      const visit = (nodes: Array<Node<TData>>) => {
        for (const n of nodes) {
          if (!isServerNode(n) || n.__dgServer !== 'group') continue;
          if (!seen.has(n.id)) {
            seen.add(n.id);
            if (n.depth < limit) {
              open[n.id] = true;
              any = true;
            }
          }
          const kids = t.children.get(n);
          if (kids) visit(kids);
        }
      };
      visit(t.roots);
      if (any) read(options).setExpanded((prev) => (prev === true ? prev : { ...prev, ...open }));
    });
  });

  const loadMore = (node: ServerNode) => {
    if (node.__dgServer !== 'more') return;
    const state = stateOf(node);
    // A level with a next cursor appends, even after an empty first page (so a cursor that never moves is caught);
    // a failed load retries its page.
    const append = !!state && (state.hasMore || (state.status === 'error' && state.items.length > 0));
    run({ target: node.target, path: node.path, append });
  };

  const retry = (node?: ServerNode) => {
    if (node) loadMore(node);
    else {
      reset();
      run({ target: 'groups', path: [], append: false });
    }
  };

  const loadedRows = (path?: string[]) => {
    // Tracked, so a derived over the loaded rows updates as pages arrive (React's `[version]` dep).
    void version;
    // Walk the groups in their display order: the cache's own order is load order.
    const { cache } = cacheRef;
    const levels = depth;
    const out: TData[] = [];
    const walk = (p: string[]) => {
      if (p.length >= levels) {
        const leaf = cache.leaves.get(groupPathKey(p));
        if (leaf) out.push(...leaf.items);
        return;
      }
      for (const g of cache.levels.get(groupPathKey(p))?.items ?? []) walk([...p, g.key]);
    };
    walk(path ?? []);
    return out;
  };

  const api: ServerGroupsApi<TData> | null = $derived.by(() => {
    if (!enabled) return null;
    void version;
    const top = current ? cacheRef.cache.levels.get(TOP_LEVEL_KEY) : undefined;
    const topGroups = top?.items ?? [];
    const status: InfiniteStatus =
      !top || (top.status === 'loading' && !top.items.length)
        ? 'loading'
        : top.status === 'error' && !top.items.length
          ? 'error'
          : top.status === 'loading'
            ? 'loadingMore'
            : 'success';
    return {
      tree,
      status,
      error: top?.status === 'error' ? top.error : null,
      totalCount: top && top.status === 'success' && !top.hasMore ? topGroups.reduce((a, g) => a + g.count, 0) : undefined,
      isFetching: controllers.size > 0,
      topGroups,
      loadedRows,
      loadMore,
      retry,
    };
  });

  return {
    get current() {
      return api;
    },
  };
}
