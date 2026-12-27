<!--
  React's `ColumnFilter.tsx`: the filter editor for one column, chosen by `meta.filterType`. The grid stores only
  finished filters, so the editor keeps what the user entered (a condition without its value) as a draft.
  `active={false}` (a collapsed sidebar section) drops the draft. A filter with several conditions shows one block for each.
-->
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
  import { joinConditions, splitConditions, type ConditionFilter } from './conditions';
  import { isColumnFilterValue, isFilterEmpty, normalizeFilter, type ColumnFilterValue, type FilterJoin, stableStringify } from '@gridwise/core';

  let { column, active = true }: { column: GridColumn<RowData>; active?: boolean } = $props();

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

  /** What the grid stores for a filter, as a key; the same for no filter and an unfinished one. */
  const filterKey = (v: ColumnFilterValue | undefined) => stableStringify((v && normalizeFilter(v)) ?? '');
  const key = $derived(filterKey(value));
  let draft = $state.raw<{ value: ColumnFilterValue | undefined; sent: string } | null>(null);
  // Compared when the filter changes, not on every update: an app may apply its `config` prop later.
  $effect.pre(() => {
    const k = key;
    untrack(() => {
      if (draft?.sent !== k) draft = null;
    });
  });
  $effect.pre(() => {
    if (!active) draft = null;
  });
  const shown = $derived(draft ? draft.value : value);
  const onEdit = (v: ColumnFilterValue | undefined) => {
    const sent = filterKey(v);
    // Compared with what was sent last: the app may not have applied it yet.
    const last = draft ? draft.sent : key;
    draft = { value: v, sent };
    if (sent !== last) onChange(v);
  };
  const DEFAULT_CONDITION = {
    text: { kind: 'text', op: 'contains' },
    number: { kind: 'number', op: 'equals' },
    date: { kind: 'date', op: 'on' },
  } as const satisfies Record<string, ConditionFilter>;
  let root: HTMLElement;
  const radioName = $props.id();
  const joined = $derived(shown && shown.kind !== 'set' && shown.kind === type ? shown : undefined);
  const join = $derived<FilterJoin>(joined?.join === 'or' ? 'or' : 'and');
  /** The conditions to show; undefined for one that isn't there yet. */
  const blocks = $derived.by((): (ConditionFilter | undefined)[] => {
    const conditions = joined ? splitConditions(joined) : [];
    // An app's own filterFn doesn't know a second condition. A server and tree data don't use it.
    const customFn = column.columnDef.filterFn !== 'grid' && !grid.table.options.manualFiltering;
    const offered = ui.props.filterConditions === 2 && !customFn && conditions.length === 1 && !isFilterEmpty(conditions[0]);
    return offered || !conditions.length ? [...conditions, undefined] : conditions;
  });
  const conditionLabel = (index: number) => (index ? `${label} ${t.filterConditionNumber(index + 1)}` : label);
  const setCondition = (index: number, v: ConditionFilter | undefined) =>
    onEdit(joinConditions(blocks.flatMap((c, i) => (i === index ? (v ?? []) : (c ?? []))), join));
  const setJoin = (next: FilterJoin) => {
    const kind = type;
    if (kind !== 'set') onEdit(joinConditions(blocks.map((c) => c ?? DEFAULT_CONDITION[kind]), next));
  };
  const removeCondition = (index: number) => {
    // Every block has one menu.
    root.querySelectorAll('select')[index - 1]?.focus();
    setCondition(index, undefined);
  };
  const onClear = () => {
    draft = null;
    onChange(undefined);
  };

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

{#snippet editor(condition: ConditionFilter | undefined, i: number)}
  {#if type === 'text'}
    <TextFilter value={condition?.kind === 'text' ? condition : undefined} onChange={(v) => setCondition(i, v)} label={conditionLabel(i)} />
  {:else if type === 'number'}
    <NumberFilter value={condition?.kind === 'number' ? condition : undefined} onChange={(v) => setCondition(i, v)} label={conditionLabel(i)} />
  {:else}
    <DateFilter value={condition?.kind === 'date' ? condition : undefined} onChange={(v) => setCondition(i, v)} label={conditionLabel(i)} presets={i === 0} />
  {/if}
{/snippet}

<div bind:this={root} class="flex w-64 flex-col gap-2 p-2">
  {#if type === 'set'}
    <SetFilter value={value?.kind === 'set' ? value : undefined} {onChange} {label} {options} />
  {:else}
    {@render editor(blocks[0], 0)}
    {#if blocks.length > 1}
      <div role="radiogroup" aria-label="{label} {t.filterJoin}" class="flex gap-2 text-xs">
        {#each ['and', 'or'] as const as j (j)}
          <label class="flex items-center gap-1">
            <input type="radio" name={radioName} checked={join === j} onchange={() => setJoin(j)} />
            {j === 'and' ? t.filterAnd : t.filterOr}
          </label>
        {/each}
      </div>
    {/if}
    {#each blocks.slice(1) as condition, i (i)}
      <div role="group" aria-label={conditionLabel(i + 1)} class="flex flex-col gap-2">
        {@render editor(condition, i + 1)}
        {#if condition}
          <div class="flex justify-end">
            <button type="button" class="rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover" onclick={() => removeCondition(i + 1)}>
              {t.filterRemoveCondition}
            </button>
          </div>
        {/if}
      </div>
    {/each}
  {/if}
  <div class="flex justify-end">
    <button
      type="button"
      class="rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover disabled:opacity-40"
      disabled={!value}
      onclick={onClear}
    >
      {t.clearFilter}
    </button>
  </div>
</div>
