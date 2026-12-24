<!--
  One region's headers (React's `RegionHeaders`). React wraps each run of same-parent headers in a `SortableContext`;
  here each header's sortable carries its parent as `group` and accepts only siblings (D14), so a run needs no wrapper.
-->
<script lang="ts">
  import type { RowData } from '@tanstack/svelte-table';
  import type { GridHeader } from '../../types';
  import { useGridUi } from '../GridContext';
  import HeaderCell from './HeaderCell.svelte';
  import PlaceholderHeaderCell from './PlaceholderHeaderCell.svelte';

  let { headers, level }: { headers: GridHeader<RowData>[]; level: number } = $props();

  const ui = useGridUi();
  const parentOf = (h: GridHeader<RowData>) => ui.grid.columnIndex.get(h.column.id)?.parentId ?? null;
</script>

{#each headers as h (h.id)}
  {#if h.isPlaceholder}
    <PlaceholderHeaderCell width={h.getSize()} />
  {:else}
    <HeaderCell
      header={h}
      rowSpan={h.subHeaders.length ? 1 : level - h.column.depth + 1}
      colIndex={ui.layout.ariaColIndex.get(h.getLeafHeaders()[0]?.column.id ?? h.column.id)}
      dragDisabled={!ui.grid.actions.canMoveColumn(h.column.id)}
      parentId={parentOf(h)}
    />
  {/if}
{/each}
