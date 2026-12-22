/** Tree data (React's `useTreeData.ts`): the tree column, then the tree model built from the rows. */
import { untrack } from 'svelte';
import type { ExpandedState, RowData, Updater } from '@tanstack/svelte-table';
import type { FilterItem, GridColumnDef, TreeDataOptions } from '../../types';
import type { GridLocale } from '../i18n/locales/en';
import { asShape, resolveColumnId, type ColumnDefShape } from '../../core/columns';
import { isColumnFilterValue, matchFilter, matchGlobal } from '../filter/filterFns';
import { buildTree, defaultExpandedIds, filterTree, type TreeModel, type TreeSource, type VisibleTree } from './treeData';
import { createTreeColumn, wrapColumnsForTree, type TreeRef } from './treeColumns';

export type TreeKind = 'path' | 'children' | 'parentId';

function kindOf<TData extends RowData>(tree: TreeDataOptions<TData> | undefined): TreeKind | null {
  if (!tree) return null;
  if (typeof tree.getDataPath === 'function') return 'path';
  if (typeof tree.getChildren === 'function') return 'children';
  if (typeof tree.getParentId === 'function') return 'parentId';
  return null;
}

export interface TreeColumnsApi<TData extends RowData> {
  readonly columns: ReadonlyArray<GridColumnDef<TData>>;
  readonly kind: TreeKind | null;
  treeRef: TreeRef<TData>;
  /** React's `optionsRef`: always the current `treeData` option. */
  optionsRef: { readonly current: TreeDataOptions<TData> | undefined };
}

/**
 * Step 1 (before the column model is built): adds the tree column and wraps the
 * other columns' accessors. Returns the columns to use and the shared tree ref.
 */
export function useTreeColumns<TData extends RowData>(
  input: () => {
    columns: ReadonlyArray<GridColumnDef<TData>>;
    treeData: TreeDataOptions<TData> | undefined;
    locale: GridLocale;
  },
): TreeColumnsApi<TData> {
  const columns = $derived(input().columns);
  const treeData = $derived(input().treeData);
  const locale = $derived(input().locale);
  const kind = $derived(kindOf(treeData));
  const header = $derived(treeData?.column?.header ?? locale.treeColumn);
  const optionsRef = {
    get current() {
      return treeData;
    },
  };
  // useTreeModel replaces `current` with a getter over its model (see there).
  const treeRef: TreeRef<TData> = { current: null };

  const treeColumns = $derived.by(() => {
    if (!kind) return columns;
    const labelOf = (row: TData): string => {
      const model = treeRef.current;
      if (model?.fillers.has(row)) return model.pathLabel.get(row) ?? '';
      const getLabel = optionsRef.current?.getLabel;
      if (getLabel) return getLabel(row);
      return model?.pathLabel.get(row) ?? '';
    };
    return [
      createTreeColumn<TData>(() => optionsRef.current?.column, header, labelOf, treeRef, () => locale),
      ...wrapColumnsForTree(columns, treeRef),
    ];
  });

  return {
    get columns() {
      return treeColumns;
    },
    get kind() {
      return kind;
    },
    treeRef,
    optionsRef,
  };
}

export interface TreeState<TData> {
  model: TreeModel<TData>;
  visible: VisibleTree<TData>;
  /** Row id of any node, including filler rows. */
  idOf: (row: TData) => string;
  nodeById: Map<string, TData>;
  allIds: string[];
}

export interface TreeModelParams<TData extends RowData> {
  kind: TreeKind | null;
  data: readonly TData[];
  optionsRef: { readonly current: TreeDataOptions<TData> | undefined };
  getRowId: (row: TData, index: number) => string;
  columns: ReadonlyArray<GridColumnDef<TData>>;
  /** Filter on the client (false when the server filters). */
  clientFiltering: boolean;
  columnFilters: FilterItem[];
  globalFilter: string;
  setExpanded: (updater: Updater<ExpandedState>) => void;
}

/**
 * Step 2 (once the rows are known): builds the tree, filters it on the client,
 * assigns ids and opens the default-expanded rows. `state` is null without tree data.
 */
export function useTreeModel<TData extends RowData>(
  params: () => TreeModelParams<TData>,
  /** The shared tree ref from `useTreeColumns`; a plain argument, so it is never read through the options getter. */
  treeRef: TreeRef<TData>,
): { readonly state: TreeState<TData> | null } {
  // One derived per input, so each step re-runs only for React's deps.
  const kind = $derived(params().kind);
  const data = $derived(params().data);
  const columns = $derived(params().columns);
  const clientFiltering = $derived(params().clientFiltering);
  const columnFilters = $derived(params().columnFilters);
  const globalFilter = $derived(params().globalFilter);
  // React keeps these in refs: read when used, never a dependency.
  const optionsNow = () => untrack(() => params().optionsRef.current);
  const getRowIdNow = (row: TData, i: number) => untrack(() => params().getRowId)(row, i);

  const model = $derived.by(() => {
    if (!kind) return null;
    const opts = optionsNow();
    let source: TreeSource<TData>;
    if (kind === 'path' && opts?.getDataPath) {
      const get = opts.getDataPath;
      source = { kind: 'path', getDataPath: (row) => get(row) };
    } else if (kind === 'children' && opts?.getChildren) {
      const get = opts.getChildren;
      source = { kind: 'children', getChildren: (row) => get(row) };
    } else if (kind === 'parentId' && opts?.getParentId) {
      const get = opts.getParentId;
      source = { kind: 'parentId', getParentId: (row) => get(row), getRowId: (row, i) => getRowIdNow(row, i) };
    } else return null;
    return buildTree(data, source, () => Object.freeze({}) as TData);
  });
  // React assigns `treeRef.current = model` while rendering. Here the column accessors read the model through a
  // getter, so they always see the current one (and the row model that calls them depends on it).
  Object.defineProperty(treeRef, 'current', { get: () => model, configurable: true });

  // Ids: fillers get a path-based id; real rows use getRowId with their index among siblings.
  const ids = $derived.by(() => {
    const map = new Map<TData, string>();
    const byId = new Map<string, TData>();
    const m = model;
    if (!m) return { map, byId, all: [] as string[] };
    const assign = (list: readonly TData[]) =>
      list.forEach((node, i) => {
        const id = m.fillerIds.get(node) ?? getRowIdNow(node, i);
        map.set(node, id);
        byId.set(id, node);
        assign(m.children.get(node) ?? []);
      });
    assign(m.roots);
    return { map, byId, all: m.all.map((n) => map.get(n) ?? '') };
  });

  // Getters for client-side filtering: every leaf column with an accessor.
  const getters = $derived.by(() => {
    const out: { id: string; get: (row: TData) => unknown; global: boolean }[] = [];
    const walk = (defs: ReadonlyArray<ColumnDefShape>) =>
      defs.forEach((d) => {
        if (d.columns?.length) walk(d.columns);
        else if (typeof d.accessorFn === 'function') {
          const fn = d.accessorFn as (row: TData, index: number) => unknown;
          out.push({ id: resolveColumnId(d), get: (row) => fn(row, 0), global: d.enableGlobalFilter !== false });
        }
      });
    walk(columns.map(asShape));
    return out;
  });

  const excludeChildren = $derived(params().optionsRef.current?.excludeChildrenWhenFiltering ?? false);
  const visible = $derived.by<VisibleTree<TData> | null>(() => {
    const m = model;
    if (!m) return null;
    const filters = clientFiltering ? columnFilters.filter((f) => isColumnFilterValue(f.value)) : [];
    const search = clientFiltering ? globalFilter.trim() : '';
    if (!filters.length && !search) return { roots: m.roots, children: m.children };
    const byId = new Map(getters.map((g) => [g.id, g.get]));
    const matches = (row: TData) =>
      filters.every((f) => {
        const get = byId.get(f.id);
        return !get || !isColumnFilterValue(f.value) || matchFilter(get(row), f.value);
      }) && (!search || getters.some((g) => g.global && matchGlobal(g.get(row), search)));
    return filterTree(m, matches, excludeChildren);
  });

  // Open the default-expanded rows the first time each parent appears; after
  // that the user's own expand/collapse choices are kept across data updates.
  // A pre-effect, as React's layout effect: the rows open before the first paint. Neither runs on the server.
  const seen = new Set<string>();
  $effect.pre(() => {
    const m = model;
    const current = ids;
    if (!m) return;
    untrack(() => {
      const opts = optionsNow();
      const idOf = (row: TData) => current.map.get(row) ?? '';
      const open = defaultExpandedIds(m, idOf, opts?.defaultExpanded ?? 0, opts?.isOpenByDefault).filter((id) => !seen.has(id));
      for (const node of m.all) if (m.children.get(node)?.length) seen.add(idOf(node));
      if (open.length) {
        params().setExpanded((prev) => (prev === true ? prev : { ...prev, ...Object.fromEntries(open.map((id) => [id, true])) }));
      }
    });
  });

  const state = $derived.by<TreeState<TData> | null>(() => {
    const m = model;
    const v = visible;
    if (!m || !v) return null;
    const current = ids;
    return {
      model: m,
      visible: v,
      idOf: (row: TData) => current.map.get(row) ?? '',
      nodeById: current.byId,
      allIds: current.all,
    };
  });

  return {
    get state() {
      return state;
    },
  };
}
