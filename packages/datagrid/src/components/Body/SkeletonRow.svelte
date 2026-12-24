<script lang="ts">
  import { useGridUi } from '../GridContext';
  import { pageOffset } from './pageOffset';

  let { start, index }: { start: number; index: number } = $props();
  const ui = useGridUi();
</script>

<div
  role="row"
  aria-rowindex={ui.headerRowCount + (ui.props.pinnedTopRows?.length ?? 0) + pageOffset(ui.grid) + index + 1}
  aria-busy="true"
  class="absolute start-0 top-0 flex items-center border-b border-dg-border"
  style:transform="translateY({start}px)"
  style:width="{ui.layout.totalWidth}px"
  style:height="{ui.rowHeight}px"
>
  {#each ui.layout.displayColumns.slice(0, 12) as c (c.id)}
    <div class="dg-cell shrink-0" style:width="{c.getSize()}px"><div class="dg-skeleton h-3 w-3/4 rounded"></div></div>
  {/each}
</div>
