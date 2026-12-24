<!-- React's `Empty` overlay. `content` is the `emptyState` prop: a snippet or a string (Q2). -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useGridUi } from '../GridContext';
  import Center from './Center.svelte';

  let { content }: { content?: Snippet | string | undefined } = $props();
  const ui = useGridUi();
  const filtered = $derived(ui.grid.config.columnFilters.length > 0 || !!ui.grid.config.globalFilter);
  const text = $derived(filtered ? ui.grid.locale.noRowsFiltered : ui.grid.locale.noRows);
</script>

<Center label={text}>
  {#if typeof content === 'function'}
    {@render content()}
  {:else if content !== undefined}
    {content}
  {:else}
    <span>{text}</span>
    {#if filtered}
      <button type="button" class="rounded-dg px-2 py-1 text-dg-accent hover:bg-dg-hover" onclick={() => ui.grid.actions.clearFilters()}>
        {ui.grid.locale.clearAllFilters}
      </button>
    {/if}
  {/if}
</Center>
