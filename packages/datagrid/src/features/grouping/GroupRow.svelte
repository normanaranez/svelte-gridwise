<!-- A group header row (React's `GroupRow.tsx`): expand toggle, group value, row count and aggregations. -->
<script lang="ts">
  import type { RowData } from '@tanstack/svelte-table';
  import type { GridRow } from '../../types';
  import { useGridUi } from '../../components/GridContext';
  import Row from '../../components/Body/Row.svelte';
  import GroupCells from './GroupCells.svelte';

  let { row, index, start }: { row: GridRow<RowData>; index: number; start: number } = $props();

  const ui = useGridUi();
  const first = $derived(ui.layout.displayColumns.find((c) => !c.id.startsWith('__'))?.id);
</script>

<Row {row} {index} {start} selected={false}>
  {#if ui.layout.start.length}
    <div class="sticky start-0 z-10 flex" style:width="{ui.layout.startWidth}px">
      <GroupCells {row} columns={ui.layout.start} {first} />
    </div>
  {/if}
  <div class="flex" style:width="{ui.layout.centerWidth}px">
    <div aria-hidden="true" class="shrink-0 bg-dg-header" style:width="{ui.layout.centerOffset}px"></div>
    <GroupCells {row} columns={ui.layout.visibleCenter} {first} />
  </div>
  {#if ui.layout.end.length}
    <div class="sticky end-0 z-10 flex" style:width="{ui.layout.endWidth}px">
      <GroupCells {row} columns={ui.layout.end} {first} />
    </div>
  {/if}
</Row>
