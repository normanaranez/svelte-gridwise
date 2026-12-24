<!--
  The last row of a server group level (React's `GroupStatusRow.tsx`): loading skeleton, or an error with Retry. When it
  mounts (it is virtualized, so only near the end of what's loaded) it loads the next page.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import type { RowData } from '@tanstack/svelte-table';
  import { useGridUi } from '../../components/GridContext';
  import type { ServerNode } from './serverGroups';

  let { node, index, start }: { node: Extract<ServerNode, { __dgServer: 'more' }>; index: number; start: number } = $props();

  const ui = useGridUi<RowData>();
  const grid = ui.grid;

  // Network side effect, keyed on the node and its status as React's effect is; the load itself is untracked so what
  // it reads doesn't re-run it.
  $effect(() => {
    const current = node;
    const shouldLoad = current.status === 'idle' || current.status === 'success';
    void current.id;
    if (shouldLoad) untrack(() => grid.serverGroups?.loadMore(current));
  });

  const error = $derived(node.status === 'error');
</script>

<div
  role="row"
  aria-rowindex={ui.headerRowCount + index + 1}
  aria-level={node.depth + 1}
  aria-busy={error ? undefined : 'true'}
  data-row-id={node.id}
  class="absolute start-0 top-0 flex items-center border-b border-dg-border"
  style:transform="translateY({start}px)"
  style:width="{ui.layout.totalWidth}px"
  style:height="{ui.rowHeight}px"
>
  {#if error}
    <div
      role="gridcell"
      aria-colspan={ui.layout.displayColumns.length}
      class="sticky start-0 flex items-center gap-2 px-3 text-dg-danger"
      style:padding-inline-start="{12 + node.depth * 16}px"
    >
      <span>{grid.locale.groupLoadError}</span>
      <button
        type="button"
        class="rounded-dg border border-dg-border px-2 py-0.5 text-xs text-dg-text hover:bg-dg-hover"
        onclick={() => grid.serverGroups?.retry(node)}>{grid.locale.retry}</button
      >
    </div>
  {:else}
    {#each ui.layout.displayColumns.slice(0, 12) as c, i (c.id)}
      <div role="gridcell" class="dg-cell shrink-0" style:width="{c.getSize()}px" style:padding-inline-start={i === 0 ? `${node.depth * 16}px` : undefined}>
        <div class="dg-skeleton h-3 w-3/4 rounded"></div>
      </div>
    {/each}
  {/if}
</div>
