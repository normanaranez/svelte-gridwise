<!--
  React's `FloatingFilter` (an inner component of `FilterRow.tsx`): a compact filter input under one column header. A
  file of its own because each keeps its own typed text.
-->
<script lang="ts" module>
  import { dateOpNeedsValue, isColumnFilterValue, type ColumnFilterValue } from '@gridwise/core';

  function toText(v: ColumnFilterValue | undefined): string {
    if (!v) return '';
    if (v.kind === 'text') return v.value ?? '';
    if (v.kind === 'number') return v.value === undefined ? '' : String(v.value);
    if (v.kind === 'date') return (dateOpNeedsValue(v.op) && v.value) || '';
    return v.values.join(', ');
  }
</script>

<script lang="ts">
  import { createDebouncer } from '@tanstack/svelte-pacer';
  import { untrack } from 'svelte';
  import type { RowData } from '@tanstack/svelte-table';
  import type { GridColumn } from '../../types';
  import { useGridUi } from '../GridContext';
  import { getFilterType } from '../../features/filter/ColumnFilter.svelte';
  import { describeFilter } from '../../features/filter/FilterChips.svelte';
  import { isSystemColumn } from '../../core/columns';
  import Icon from '../Icon.svelte';

  let { column }: { column: GridColumn<RowData> } = $props();

  const ui = useGridUi();
  const grid = ui.grid;
  const type = $derived(getFilterType(column.columnDef.meta));
  const value = $derived.by(() => {
    const raw = grid.config.columnFilters.find((f) => f.id === column.id)?.value;
    return isColumnFilterValue(raw) ? raw : undefined;
  });
  // What the user typed, until the committed value changes, whatever it changes to (React resets its state in an
  // effect on `value`; comparing values can't tell "cleared back to undefined" from "unchanged").
  let typed = $state<string | null>(null);
  const text = $derived(typed ?? toText(value));
  $effect.pre(() => {
    void value;
    untrack(() => (typed = null));
  });

  // An input holds one condition: typing would erase the others.
  const several = $derived(value && value.kind !== 'set' && value.more?.length ? value : undefined);

  const commit = createDebouncer(
    (s: string) => {
      // Text typed before a filter with several conditions arrived would erase them.
      if (several) return;
      const v = value;
      if (type === 'number') {
        const n = s.trim() === '' ? undefined : Number(s);
        const op = v?.kind === 'number' ? v.op : 'equals';
        grid.actions.setColumnFilter(column.id, n === undefined ? undefined : { kind: 'number', op, value: n });
      } else if (type === 'date') {
        grid.actions.setColumnFilter(column.id, s ? { kind: 'date', op: v?.kind === 'date' && dateOpNeedsValue(v.op) ? v.op : 'on', value: s } : undefined);
      } else {
        grid.actions.setColumnFilter(column.id, s ? { kind: 'text', op: v?.kind === 'text' ? v.op : 'contains', value: s } : undefined);
      }
    },
    { wait: 250 },
  );

  const label = $derived(`${grid.locale.filter} ${grid.getLabel(column.id)}`);
  const inert = $derived(isSystemColumn(column.id) || !column.getCanFilter());
</script>

{#if inert}
  <div role="gridcell" class="h-full shrink-0 border-e border-b border-dg-border bg-dg-header" style:width="{column.getSize()}px"></div>
{:else}
  <div
    role="gridcell"
    class="flex h-full shrink-0 items-center gap-1 border-e border-b border-dg-border bg-dg-header px-1 {ui.classNames.filterCell ?? ''}"
    style:width="{column.getSize()}px"
  >
    {#if type === 'set' || several}
      <button
        type="button"
        class="flex h-6 w-full items-center gap-1 truncate rounded-dg border border-dg-input-border bg-dg-input px-1.5 text-start text-dg-muted"
        aria-label={label}
        onclick={() => ui.setFilterOpenFor(column.id)}
      >
        <Icon name="filter" />
        <span class="truncate">{several ? describeFilter(several, grid.locale) : toText(value)}</span>
      </button>
    {:else}
      <input
        type={type === 'number' ? 'number' : type === 'date' ? 'date' : 'text'}
        aria-label={label}
        value={text}
        oninput={(e) => {
          typed = e.currentTarget.value;
          commit.maybeExecute(e.currentTarget.value);
        }}
        onkeydown={(e) => e.stopPropagation()}
        class="h-6 w-full min-w-0 rounded-dg border border-dg-input-border bg-dg-input px-1.5 text-dg-text outline-none focus-visible:border-dg-accent"
      />
    {/if}
  </div>
{/if}
