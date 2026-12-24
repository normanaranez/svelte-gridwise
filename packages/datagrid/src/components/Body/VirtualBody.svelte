<!--
  The virtualized body (React's `VirtualBody.tsx`). Triggers the next page when the user scrolls near the end.
  An expanded master-detail row renders its panel through `Row`'s `detail` snippet.
-->
<script module lang="ts">
  export const LOADING_MORE_ROWS = 3;
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { createThrottler } from '@tanstack/svelte-pacer';
  import { useGridUi } from '../GridContext';
  import Row from './Row.svelte';
  import SkeletonRow from './SkeletonRow.svelte';
  import GroupRow from '../../features/grouping/GroupRow.svelte';
  import GroupStatusRow from '../../features/grouping/GroupStatusRow.svelte';
  import DetailRow from '../../features/detail/DetailRow.svelte';
  import { isNearEnd } from '../../features/infinite/useInfiniteRows.svelte';
  import { isServerNode } from '../../features/grouping/serverGroups';

  let { threshold }: { threshold: number } = $props();

  const ui = useGridUi();
  const grid = ui.grid;
  const items = $derived(ui.rowVirtualizer.getVirtualItems());
  const totalSize = $derived(ui.rowVirtualizer.getTotalSize());
  const lastIndex = $derived(items[items.length - 1]?.index ?? -1);
  let endFired = false;

  // Throttled "near the bottom" check (scroll fires far more often than needed). It reads the data when it runs, as
  // React's throttled callback sees the latest render.
  const check = createThrottler(
    (last: number) => {
      const rows = grid.rows;
      const data = grid.data;
      if (!isNearEnd(last, rows.length, threshold)) return;
      if (data.hasNextPage && !data.isFetching && data.status !== 'error') data.fetchNextPage();
      if (!data.hasNextPage && rows.length > 0 && last >= rows.length - 1 && !endFired) {
        endFired = true;
        ui.props.onScrollEnd?.();
      }
    },
    { wait: 100, leading: true, trailing: true },
  );

  $effect(() => {
    const last = lastIndex;
    const count = grid.rows.length;
    void grid.data.hasNextPage;
    void grid.data.isFetching;
    untrack(() => {
      if (last >= 0 || count === 0) check.maybeExecute(last);
    });
  });

  $effect(() => {
    if (grid.data.hasNextPage) endFired = false;
  });

  // Server groups page through "more" rows, which load when they mount. Start the ones within `threshold` rows below
  // the window too, like the top-level infinite scroll does.
  $effect(() => {
    const serverGroups = grid.serverGroups;
    const rows = grid.rows;
    const last = lastIndex;
    if (!serverGroups || last < 0) return;
    untrack(() => {
      const end = Math.min(rows.length - 1, last + threshold);
      for (let i = last + 1; i <= end; i++) {
        const node = rows[i]?.original;
        if (isServerNode(node) && node.__dgServer === 'more' && (node.status === 'idle' || node.status === 'success')) {
          serverGroups.loadMore(node);
        }
      }
    });
  });

  const showEnd = $derived(grid.data.isServer && !grid.data.hasNextPage && grid.rows.length > 0 && grid.data.status === 'success');
</script>

<div
  role="rowgroup"
  class="relative {ui.classNames.body ?? ''}"
  style:height="{totalSize + (showEnd ? 32 : 0)}px"
  style:width="{ui.layout.totalWidth}px"
>
  {#each items as item (item.key)}
    {const row = $derived(grid.rows[item.index])}
    {#if !row}
      <SkeletonRow start={item.start} index={item.index} />
    {:else if isServerNode(row.original) && row.original.__dgServer === 'more'}
      <GroupStatusRow node={row.original} start={item.start} index={item.index} />
    {:else if grid.isGroupRow(row)}
      <GroupRow {row} index={item.index} start={item.start} />
    {:else}
      <!-- One Row whether or not its panel is open, as React keeps one keyed Row and only changes its `detail`: two
           branches would re-create the row (and the focused cell) on every open and close. -->
      {#snippet panel()}<DetailRow {row} index={item.index} />{/snippet}
      <Row
        {row}
        index={item.index}
        start={item.start}
        selected={grid.selection.isSelected(row.id)}
        detail={ui.props.renderDetail && row.getCanExpand() && row.getIsExpanded() ? panel : undefined}
      />
    {/if}
  {/each}
  {#if showEnd}
    <div
      class="absolute start-0 flex h-8 items-center justify-center text-xs text-dg-muted"
      style:top="{totalSize}px"
      style:width="{Math.min(ui.layout.totalWidth, ui.scrollRef.current?.clientWidth ?? ui.layout.totalWidth)}px"
    >
      {grid.locale.endOfData}
    </div>
  {/if}
</div>
