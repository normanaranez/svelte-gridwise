<script lang="ts">
  import type { HeaderGroup, RowData } from '@tanstack/svelte-table';
  import type { GridFeatures } from '../../core/features';
  import { useGridUi } from '../GridContext';
  import RegionHeaders from './RegionHeaders.svelte';
  import { windowHeaders } from './windowHeaders';

  type Group = HeaderGroup<GridFeatures, RowData>;

  let { level, start, center, end }: { level: number; start: Group | undefined; center: Group | undefined; end: Group | undefined } =
    $props();

  const ui = useGridUi();
  const win = $derived(windowHeaders(center?.headers ?? [], ui.layout.centerRange));
</script>

<div role="row" aria-rowindex={level + 1} class="flex" style:height="{ui.headerHeight}px" style:width="{ui.layout.totalWidth}px">
  {#if ui.layout.start.length}
    <div class="dg-pinned-start sticky start-0 z-20 flex bg-dg-header" style:width="{ui.layout.startWidth}px">
      <RegionHeaders {level} headers={start?.headers ?? []} />
    </div>
  {/if}
  <div class="flex" style:width="{ui.layout.centerWidth}px">
    <div aria-hidden="true" class="shrink-0" style:width="{win.offset}px"></div>
    <RegionHeaders {level} headers={win.headers} />
  </div>
  {#if ui.layout.end.length}
    <div class="dg-pinned-end sticky end-0 z-20 flex bg-dg-header" style:width="{ui.layout.endWidth}px">
      <RegionHeaders {level} headers={end?.headers ?? []} />
    </div>
  {/if}
</div>
