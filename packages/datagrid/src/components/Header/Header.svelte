<!--
  Sticky header: grouped header rows and the optional floating filter row. The drag & drop context is provided by
  `DataGrid` so headers can also be dropped on the group panel. React wraps the top level in a `SortableContext`;
  here each header's sortable `group` does that (D14).
-->
<script lang="ts">
  import { useGridUi } from '../GridContext';
  import HeaderGroupRow from './HeaderGroupRow.svelte';
  import FilterRow from './FilterRow.svelte';

  const ui = useGridUi();
  const start = $derived(ui.grid.table.getStartHeaderGroups());
  const center = $derived(ui.grid.table.getCenterHeaderGroups());
  const end = $derived(ui.grid.table.getEndHeaderGroups());
  const levels = $derived(Math.max(start.length, center.length, end.length));
</script>

<div
  role="rowgroup"
  data-dg-sticky="top"
  class="sticky top-0 z-30 bg-dg-header {ui.classNames.header ?? ''}"
  style:width="{ui.layout.totalWidth}px"
>
  {#each { length: levels }, level (level)}
    <HeaderGroupRow {level} start={start[level]} center={center[level]} end={end[level]} />
  {/each}
  {#if ui.floatingFilters}<FilterRow />{/if}
</div>
