<!-- React's `FilterRow.tsx`: the floating filter row under the headers (`floatingFilters`). -->
<script lang="ts">
  import { useGridUi } from '../GridContext';
  import FloatingFilter from './FloatingFilter.svelte';

  const ui = useGridUi();
</script>

<div
  role="row"
  aria-rowindex={ui.grid.table.getHeaderGroups().length + 1}
  class="flex"
  style:height="{Math.max(32, ui.rowHeight)}px"
  style:width="{ui.layout.totalWidth}px"
>
  {#if ui.layout.start.length}
    <div class="dg-pinned-start sticky start-0 z-20 flex" style:width="{ui.layout.startWidth}px">
      {#each ui.layout.start as c (c.id)}<FloatingFilter column={c} />{/each}
    </div>
  {/if}
  <div class="flex" style:width="{ui.layout.centerWidth}px">
    <div aria-hidden="true" class="shrink-0" style:width="{ui.layout.centerOffset}px"></div>
    {#each ui.layout.visibleCenter as c (c.id)}<FloatingFilter column={c} />{/each}
  </div>
  {#if ui.layout.end.length}
    <div class="dg-pinned-end sticky end-0 z-20 flex" style:width="{ui.layout.endWidth}px">
      {#each ui.layout.end as c (c.id)}<FloatingFilter column={c} />{/each}
    </div>
  {/if}
</div>
