<!-- The expand column's button (React's `ExpandToggle` in `useMasterDetail.tsx`). -->
<script lang="ts">
  import type { RowData } from '@tanstack/svelte-table';
  import type { GridRow } from '../../types';
  import { useGridUi } from '../../components/GridContext';
  import Icon from '../../components/Icon.svelte';
  import { detailModeOf, detailToggleOf, setDetail } from './useMasterDetail';

  let { row }: { row: GridRow<RowData> } = $props();

  const ui = useGridUi();
  const canExpand = $derived(row.getCanExpand());
  const expanded = $derived(row.getIsExpanded());
</script>

<!-- `hasDetail` said no: an empty cell. -->
{#if canExpand}<button
    type="button"
    aria-label={expanded ? ui.grid.locale.collapseRow : ui.grid.locale.expandRow}
    aria-expanded={expanded}
    tabindex={-1}
    onmousedown={(e) => e.stopPropagation()}
    onclick={(e) => {
      e.stopPropagation();
      setDetail(ui.grid.table, row, !expanded, detailModeOf(ui.props), detailToggleOf(ui.props));
    }}
    class="rounded p-0.5 hover:bg-dg-hover"><Icon name={expanded ? 'chevron-down' : 'chevron-right'} /></button
  >{/if}
