<!--
  React's `PinnedRows`: `pinnedTopRows` and `pinnedBottomRows`. They render from their own core-only table over the same
  column definitions, so custom `cell` renderers get a real cell context, and the data rows' sorting, filters, selection
  and export never see them. They carry `data-pinned` and no `data-row-id`, so row lookups by id can't confuse them with
  data rows.
-->
<script lang="ts">
  import { createTable, FlexRender, tableFeatures, type ColumnDef, type RowData } from '@tanstack/svelte-table';
  import type { GridColumn } from '../../types';
  import { useGridUi } from '../../components/GridContext';
  import { formatValue } from '../../core/format';
  import { isSystemColumn } from '../../core/columns';
  import { rawArray } from '../../core/raw';

  let { side, rowIndexStart }: { side: 'top' | 'bottom'; rowIndexStart: number } = $props();

  const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
  // Pinned rows only need cells: no sorting, filtering or other features.
  const pinnedFeatures = tableFeatures({});
  type PinnedFeatures = typeof pinnedFeatures;

  const ui = useGridUi();
  const grid = ui.grid;
  // Copied raw (never proxied, D26); reading every item also follows an app's `$state` array one level deep, as Vue
  // watches it.
  const pinnedData = $derived(rawArray((side === 'top' ? ui.props.pinnedTopRows : ui.props.pinnedBottomRows) ?? []));
  const columns = $derived(rawArray(ui.props.columns as ColumnDef<PinnedFeatures, RowData>[]));
  const table = createTable<PinnedFeatures, RowData>({
    features: pinnedFeatures,
    get columns() {
      return columns;
    },
    get data() {
      return pinnedData;
    },
    getRowId: (_row: RowData, index: number) => String(index),
  });
  const rows = $derived.by(() => {
    void pinnedData;
    void columns;
    return table.getRowModel().rows;
  });
  type PinnedRow = (typeof rows)[number];

  const hasRenderer = (id: string) => (grid.getColumnInfo(id)?.def as { cell?: unknown } | undefined)?.cell !== undefined;
</script>

<!-- Written flush: Svelte keeps markup whitespace, and a row's text (copy, the twins) must read as React's. -->
{#snippet cellOf(row: PinnedRow, c: GridColumn<RowData>)}{const pc = $derived(
    isSystemColumn(c.id) ? undefined : row.getAllCells().find((x) => x.column.id === c.id),
  )}<div
    role="gridcell"
    data-col-id={c.id}
    class="dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border {justify[grid.actions.getAlign(c.id).align]}"
    style:width="{c.getSize()}px"
    style:height="{ui.rowHeight}px"
    ><div class="dg-cell-content min-w-0 truncate">{#if pc}{#if hasRenderer(c.id)}<FlexRender cell={pc} />{:else}{formatValue(
            pc.getValue(),
            row.original,
            c.columnDef.meta,
            grid.locale.code,
          )}{/if}{/if}</div></div
  >{/snippet}

{#if rows.length}
  <div role="rowgroup" class={side === 'bottom' ? 'border-t-2 border-dg-border' : 'border-b-2 border-dg-border'} style:width="{ui.layout.totalWidth}px">
    {#each rows as row, i (row.id)}
      <div role="row" aria-rowindex={rowIndexStart + i} data-pinned={side} class="flex bg-dg-header {ui.classNames.pinnedRow ?? ''}"
        >{#if ui.layout.start.length}<div class="dg-pinned-start sticky start-0 z-10 flex bg-dg-header" style:width="{ui.layout.startWidth}px"
            >{#each ui.layout.start as c (c.id)}{@render cellOf(row, c)}{/each}</div
          >{/if}<div class="flex" style:width="{ui.layout.centerWidth}px"
          ><div aria-hidden="true" class="shrink-0" style:width="{ui.layout.centerOffset}px"></div
          >{#each ui.layout.visibleCenter as c (c.id)}{@render cellOf(row, c)}{/each}</div
        >{#if ui.layout.end.length}<div class="dg-pinned-end sticky end-0 z-10 flex bg-dg-header" style:width="{ui.layout.endWidth}px"
            >{#each ui.layout.end as c (c.id)}{@render cellOf(row, c)}{/each}</div
          >{/if}</div
      >
    {/each}
  </div>
{/if}
