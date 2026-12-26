<!--
  Detail panel under an expanded row (React's `DetailRow.tsx`). It stays pinned to the visible width of the grid while
  the row scrolls horizontally, and its height is measured (with `renderDetail` set, every row measures itself).
-->
<script lang="ts">
  import type { RowData } from '@tanstack/svelte-table';
  import type { GridRow } from '../../types';
  import { useGridUi } from '../../components/GridContext';
  import { pageOffset } from '../../components/Body/pageOffset';
  import CellErrorBoundary from '../../components/Body/CellErrorBoundary.svelte';
  import { isSystemColumn } from '../../core/columns';

  let { row, index }: { row: GridRow<RowData>; index: number } = $props();

  const ui = useGridUi();
  const grid = ui.grid;
  // React reads `clientWidth` on every body render (scrolls and resizes re-render it); `clientWidth` isn't reactive here,
  // so the panel follows the scroll element with a ResizeObserver while it is open. Never runs on the server.
  let width = $state<number | undefined>(undefined);
  $effect(() => {
    const el = ui.scrollRef.current;
    if (!el) return;
    width = el.clientWidth;
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      width = el.clientWidth;
    });
    observer.observe(el);
    return () => observer.disconnect();
  });
  const height = $derived(ui.props.detailHeight ?? 'auto');
  // The number a screen reader announces for the row itself (Row's aria-rowindex).
  const rowNumber = $derived(ui.headerRowCount + (ui.props.pinnedTopRows?.length ?? 0) + pageOffset(grid) + index + 1);

  const onkeydown = (e: KeyboardEvent) => {
    // No stopPropagation here: hotkeys listen on the grid, so stopping the key would also silence a nested grid's
    // shortcuts. The grid ignores panel keys itself (useGridHotkeys `run`, isGridTarget).
    // Escape goes back to the row, unless something in the panel used it (a menu, a nested editor).
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    const panel = e.currentTarget as HTMLElement;
    // A popup portaled elsewhere never reaches here through the DOM; one inside the panel that is open (a combobox or
    // menu button) owns its Escape, which closes it.
    const target = e.target as Element;
    if (!panel.contains(target)) return;
    const open = target.closest('[aria-expanded="true"]');
    if (open && panel.contains(open)) return;
    e.preventDefault();
    const focused = grid.table.getFocusedCell();
    const columnId =
      focused?.row.id === row.id ? focused.column.id : row.getVisibleCells().find((c) => !isSystemColumn(c.column.id))?.column.id;
    if (columnId) ui.focusCell(row.id, columnId);
  };
</script>

{#if ui.props.renderDetail}
  {const renderDetail = $derived(ui.props.renderDetail)}
  <!-- A row may only contain cells: the panel sits in one cell spanning the row, pinned to the visible width. -->
  <div
    role="gridcell"
    aria-colspan={row.getVisibleCells().length}
    data-dg-detail=""
    class="sticky start-0"
    style:width={width === undefined ? undefined : `${width}px`}
  >
    <!-- The panel stops clicks so they don't select the row; keys go through to its own content. -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
    <div
      role="region"
      aria-label={grid.locale.detailPanel(rowNumber)}
      class="overflow-auto border-b border-dg-border bg-dg-bg p-3"
      style:height={height === 'auto' ? undefined : `${height}px`}
      onclick={(e) => e.stopPropagation()}
      onmousedown={(e) => e.stopPropagation()}
      ondblclick={(e) => e.stopPropagation()}
      {onkeydown}
    >
      <CellErrorBoundary>
        {@render renderDetail(row)}
        {#snippet fallback()}<span class="text-dg-danger">{grid.locale.renderError}</span>{/snippet}
      </CellErrorBoundary>
    </div>
  </div>
{/if}
