<!-- React's `ColumnFilter.tsx`: the filter editor for one column, chosen by `meta.filterType`. -->
<script lang="ts" module>
  import type { FilterType, GridColumnMeta } from '../../types';

  export function getFilterType(meta: GridColumnMeta | undefined): FilterType {
    if (meta?.filterType) return meta.filterType;
    if (meta?.dataType === 'number') return 'number';
    if (meta?.dataType === 'date') return 'date';
    return 'text';
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import type { RowData } from '@tanstack/svelte-table';
  import type { GridColumn } from '../../types';
  import { useGridUi } from '../../components/GridContext';
  import TextFilter from './filters/TextFilter.svelte';
  import NumberFilter from './filters/NumberFilter.svelte';
  import DateFilter from './filters/DateFilter.svelte';
  import SetFilter from './filters/SetFilter.svelte';
  import { isColumnFilterValue, type ColumnFilterValue } from '@gridwise/core';
  import { stableStringify } from '../persistence/config';

  let { column }: { column: GridColumn<RowData> } = $props();

  const ui = useGridUi();
  const grid = ui.grid;
  const t = $derived(grid.locale);
  const meta = $derived(column.columnDef.meta);
  const type = $derived(getFilterType(meta));
  const label = $derived(grid.getLabel(column.id));
  const value = $derived.by(() => {
    const raw = grid.config.columnFilters.find((f) => f.id === column.id)?.value;
    return isColumnFilterValue(raw) ? raw : undefined;
  });
  const onChange = (v: ColumnFilterValue | undefined) => grid.actions.setColumnFilter(column.id, v);

  // The other columns' filters and the search, as a key: an editor that stays open (the sidebar's Filters tab) asks
  // for options again when they change, even if the row count doesn't.
  const others = $derived(grid.config.columnFilters.filter((f) => f.id !== column.id));
  const contextKey = $derived(stableStringify([others, grid.config.globalFilter]));
  // React's useMemo deps, and only those: a loader keeps its identity until one changes (SetFilter reloads when it
  // does). The rest is read untracked; `others` is a new array on every filter change, this column's own ticks
  // included, which reloaded an open server list on each click and destroyed the ticked checkbox.
  const options = $derived.by((): string[] | ((signal: AbortSignal) => Promise<string[]> | string[]) => {
    const deps = {
      type,
      filterOptions: meta?.filterOptions,
      getFilterOptions: ui.getFilterOptions,
      isServer: grid.data.isServer,
      id: column.id,
    };
    void grid.rows.length;
    void contextKey;
    return untrack(() => {
      if (deps.type !== 'set') return [];
      if (deps.filterOptions) return [...deps.filterOptions];
      const getFilterOptions = deps.getFilterOptions;
      if (getFilterOptions && deps.isServer) {
        const id = deps.id;
        const columnFilters = others;
        const globalFilter = grid.config.globalFilter;
        return (signal: AbortSignal) => getFilterOptions(id, { signal, columnFilters, globalFilter });
      }
      const values = new Set<string>();
      for (const key of column.getFacetedUniqueValues().keys()) values.add(key === null || key === undefined ? '' : String(key));
      return [...values].sort((a, b) => a.localeCompare(b, t.code));
    });
  });
</script>

<div class="flex w-64 flex-col gap-2 p-2">
  {#if type === 'text'}
    <TextFilter value={value?.kind === 'text' ? value : undefined} {onChange} {label} />
  {:else if type === 'number'}
    <NumberFilter value={value?.kind === 'number' ? value : undefined} {onChange} {label} />
  {:else if type === 'date'}
    <DateFilter value={value?.kind === 'date' ? value : undefined} {onChange} {label} />
  {:else}
    <SetFilter value={value?.kind === 'set' ? value : undefined} {onChange} {label} {options} />
  {/if}
  <div class="flex justify-end">
    <button
      type="button"
      class="rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover disabled:opacity-40"
      disabled={!value}
      onclick={() => onChange(undefined)}
    >
      {t.clearFilter}
    </button>
  </div>
</div>
