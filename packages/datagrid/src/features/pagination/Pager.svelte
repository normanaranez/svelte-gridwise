<!--
  React's `Pager`: the pager bar under the grid (`pagination`): page size, the rows shown, the page, and the page buttons.
-->
<script lang="ts">
  import { useGridUi } from '../../components/GridContext';
  import Icon from '../../components/Icon.svelte';

  const DEFAULT_SIZES = [10, 25, 50, 100];
  const button =
    'inline-flex h-7 w-7 items-center justify-center rounded-dg hover:bg-dg-hover disabled:pointer-events-none disabled:opacity-40';

  const ui = useGridUi();
  const grid = ui.grid;
  const p = $derived(grid.pagination);
  const t = $derived(grid.locale);
  const options = $derived.by(() => {
    const sizes = ui.props.pageSizeOptions ?? DEFAULT_SIZES;
    if (!p) return sizes;
    return sizes.includes(p.pageSize) ? sizes : [...sizes, p.pageSize].sort((a, b) => a - b);
  });
  // While a server page loads there are no rows yet: show the range it will have.
  const range = $derived.by(() => {
    if (!p) return { from: 0, to: 0 };
    const loading = !grid.rows.length && grid.data.isFetching;
    const shown = loading ? Math.min(p.pageSize, Math.max(0, (p.rowCount ?? Infinity) - p.pageIndex * p.pageSize)) : grid.rows.length;
    return { from: shown ? p.pageIndex * p.pageSize + 1 : 0, to: p.pageIndex * p.pageSize + shown };
  });
</script>

<!-- Chevrons point the way pages go, so they flip in right-to-left layouts. -->
{#snippet chevron(back: boolean, double: boolean)}
  {#if double}
    <span aria-hidden="true" class="flex -space-x-2">
      <Icon name="chevron-right" width={14} height={14} class={back ? 'rotate-180 rtl:rotate-0' : 'rtl:rotate-180'} />
      <Icon name="chevron-right" width={14} height={14} class={back ? 'rotate-180 rtl:rotate-0' : 'rtl:rotate-180'} />
    </span>
  {:else}
    <span aria-hidden="true" class="flex"><Icon name="chevron-right" width={14} height={14} class={back ? 'rotate-180 rtl:rotate-0' : 'rtl:rotate-180'} /></span>
  {/if}
{/snippet}

{#if p}
  <nav
    aria-label={t.pagination}
    class="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 border-t border-dg-border px-2 py-1 text-xs {ui.classNames.pager ?? ''}"
  >
    <label class="flex items-center gap-2">
      <span>{t.rowsPerPage}</span>
      <select
        class="h-7 rounded-dg border border-dg-input-border bg-dg-input px-1"
        value={p.pageSize}
        onchange={(e) => p.setPagination({ pageSize: Number(e.currentTarget.value) })}
      >
        {#each options as n (n)}
          <option value={n}>{n}</option>
        {/each}
      </select>
    </label>
    <span>{t.pageRange(range.from, range.to, p.rowCount)}</span>
    <span>{t.pageStatus(p.pageIndex + 1, p.pageCount)}</span>
    <span class="flex items-center gap-0.5">
      <button type="button" class={button} aria-label={t.firstPage} title={t.firstPage} disabled={!p.canPreviousPage} onclick={() => p.setPagination({ pageIndex: 0 })}
        >{@render chevron(true, true)}</button
      >
      <button
        type="button"
        class={button}
        aria-label={t.previousPage}
        title={t.previousPage}
        disabled={!p.canPreviousPage}
        onclick={() => p.setPagination({ pageIndex: p.pageIndex - 1 })}>{@render chevron(true, false)}</button
      >
      <button
        type="button"
        class={button}
        aria-label={t.nextPage}
        title={t.nextPage}
        disabled={!p.canNextPage}
        onclick={() => p.setPagination({ pageIndex: p.pageIndex + 1 })}>{@render chevron(false, false)}</button
      >
      {#if p.pageCount !== undefined}
        {const last = $derived(p.pageCount - 1)}
        <button type="button" class={button} aria-label={t.lastPage} title={t.lastPage} disabled={!p.canNextPage} onclick={() => p.setPagination({ pageIndex: last })}
          >{@render chevron(false, true)}</button
        >
      {/if}
    </span>
  </nav>
{/if}
