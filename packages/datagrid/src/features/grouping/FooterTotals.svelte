<!-- Pinned footer with `meta.aggregation` totals over every loaded (filtered) row (React's `FooterTotals.tsx`). -->
<script lang="ts">
  import type { RowData } from '@tanstack/svelte-table';
  import type { GridColumn } from '../../types';
  import { useGridUi } from '../../components/GridContext';
  import { formatValue } from '../../core/format';
  import { getAggregatedValue, leafRowsOf } from './useRowGrouping';
  import { combineAggregates } from './serverGroups';

  const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;

  const ui = useGridUi<RowData>();
  const grid = ui.grid;
  const leaves = $derived(grid.rows.flatMap(leafRowsOf));
  const first = $derived(ui.layout.displayColumns.find((c) => !c.id.startsWith('__'))?.id);

  const content = (c: GridColumn<RowData>): string => {
    const agg = c.columnDef.meta?.aggregation;
    if (c.id === first && !agg) return grid.locale.total;
    if (!agg) return '';
    return formatValue(
      grid.serverGroups ? combineAggregates(agg, grid.serverGroups.topGroups, c.id) : getAggregatedValue(leaves, c),
      undefined,
      c.columnDef.meta,
      grid.locale.code,
    );
  };
</script>

{#snippet cells(columns: GridColumn<RowData>[])}
  {#each columns as c (c.id)}
    <div
      role="gridcell"
      class="dg-cell flex shrink-0 items-center border-e border-dg-border font-semibold {justify[grid.actions.getAlign(c.id).align]}"
      style:width="{c.getSize()}px"
      style:height="{ui.rowHeight}px">{content(c)}</div>
  {/each}
{/snippet}

<div role="rowgroup" data-dg-sticky="bottom" class="sticky bottom-0 z-20 border-t-2 border-dg-border bg-dg-header" style:width="{ui.layout.totalWidth}px">
  <div role="row" class="flex">
    {#if ui.layout.start.length}
      <div class="dg-pinned-start sticky start-0 z-10 flex bg-dg-header" style:width="{ui.layout.startWidth}px">
        {@render cells(ui.layout.start)}
      </div>
    {/if}
    <div class="flex" style:width="{ui.layout.centerWidth}px">
      <div aria-hidden="true" class="shrink-0" style:width="{ui.layout.centerOffset}px"></div>
      {@render cells(ui.layout.visibleCenter)}
    </div>
    {#if ui.layout.end.length}
      <div class="dg-pinned-end sticky end-0 z-10 flex bg-dg-header" style:width="{ui.layout.endWidth}px">
        {@render cells(ui.layout.end)}
      </div>
    {/if}
  </div>
</div>
