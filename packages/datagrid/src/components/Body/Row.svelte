<!--
  One body row (React's `Row.tsx`). `detail` (master-detail, group 11) and `children` (group rows, group 9) are
  snippets.
-->
<script lang="ts">
  import type { EditingInternal } from '../../features/editing/useCellEditing.svelte';
  import { untrack, type Snippet } from 'svelte';
  import type { RowData } from '@tanstack/svelte-table';
  import type { GridRow } from '../../types';
  import { useGridUi } from '../GridContext';
  import RegionCells from './RegionCells.svelte';
  import { pageOffset } from './pageOffset';

  let {
    row,
    index,
    start,
    selected,
    detail,
    children,
  }: {
    row: GridRow<RowData>;
    index: number;
    start: number;
    selected: boolean;
    /** Extra content rendered under the cells (master-detail). */
    detail?: Snippet | undefined;
    /** Replaces the cells (group rows). */
    children?: Snippet | undefined;
  } = $props();

  const ui = useGridUi();
  const grid = ui.grid;
  const selectable = $derived(!!ui.props.selectionMode && ui.props.selectionMode !== 'none');
  const treeLike = $derived(!!grid.tree || grid.grouped);
  // Measured rows report their height to the virtualizer (React's `ref={rowVirtualizer.measureElement}`).
  const measured = $derived(ui.dynamicRowHeight || !!detail);
  // Untracked: an attachment re-runs when what it reads changes, and the virtualizer getter changes on every store
  // emit (and the measure function reads options), which would re-measure every visible row per update. React's ref
  // measures once; ResizeObserver does the rest.
  const measure = (node: HTMLDivElement) => {
    untrack(() => ui.rowVirtualizer.measureElement(node));
  };

  const onclick = (e: MouseEvent) => {
    if (selectable && !ui.props.checkboxSelection) grid.selection.handleRowClick(row.id, index, e);
    ui.props.onRowClick?.(row, e);
  };
  const ondblclick = (e: MouseEvent) => ui.props.onRowDoubleClick?.(row, e);
</script>

<!-- Rows are reached by the grid's keyboard navigation (roving focus on cells), as in React. -->
<!-- svelte-ignore a11y_interactive_supports_focus, a11y_click_events_have_key_events -->
<div
  {@attach measured && measure}
  role="row"
  aria-rowindex={ui.headerRowCount + (ui.props.pinnedTopRows?.length ?? 0) + pageOffset(grid) + index + 1}
  aria-level={treeLike ? row.depth + 1 : undefined}
  aria-busy={(grid.editing as EditingInternal<RowData>).isRowSaving(row.id) || undefined}
  aria-selected={selectable ? selected : undefined}
  aria-expanded={treeLike && row.getCanExpand() ? row.getIsExpanded() : undefined}
  data-index={index}
  data-row-id={row.id}
  data-dragging={ui.rowDrag.state?.rowId === row.id || undefined}
  data-drop={ui.rowDrag.state?.target?.rowId === row.id ? ui.rowDrag.state.target.position : undefined}
  {onclick}
  {ondblclick}
  class="dg-row absolute start-0 top-0 flex flex-col {ui.classNames.row ?? ''}"
  style:z-index={grid.editing.active?.rowId === row.id ? 30 : undefined}
  style:transform="translateY({start}px)"
  style:width="{ui.layout.totalWidth}px"
  style:height={measured ? undefined : `${ui.rowHeight}px`}
>
  <div class="flex" style:min-height="{ui.rowHeight}px" style:height={ui.dynamicRowHeight ? undefined : `${ui.rowHeight}px`}>
    {#if children}
      {@render children()}
    {:else}
      {#if ui.layout.start.length}
        <div class="dg-pinned-start sticky start-0 z-10 flex bg-dg-bg" style:width="{ui.layout.startWidth}px">
          <RegionCells {row} columns={ui.layout.start} />
        </div>
      {/if}
      <div class="flex bg-dg-bg" style:width="{ui.layout.centerWidth}px">
        <div aria-hidden="true" class="shrink-0" style:width="{ui.layout.centerOffset}px"></div>
        <RegionCells {row} columns={ui.layout.visibleCenter} />
      </div>
      {#if ui.layout.end.length}
        <div class="dg-pinned-end sticky end-0 z-10 flex bg-dg-bg" style:width="{ui.layout.endWidth}px">
          <RegionCells {row} columns={ui.layout.end} />
        </div>
      {/if}
    {/if}
  </div>
  {@render detail?.()}
</div>
