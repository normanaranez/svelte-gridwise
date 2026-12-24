<!-- React's `ErrorState`. `render` is the `errorState` snippet. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useGridUi } from '../GridContext';

  let { error, retry, render }: { error: unknown; retry: () => void; render?: Snippet<[error: unknown, retry: () => void]> | undefined } =
    $props();
  const ui = useGridUi();
</script>

<!-- In a row and a cell, as the overlays are (Center.svelte): the grid element may only contain rows (DECISIONS D45). -->
<div role="row" class="sticky start-0 w-full">
  <div role="gridcell">
    <div role="alert" class="flex w-full flex-col items-center justify-center gap-2 p-8 text-center">
      {#if render}
        {@render render(error, retry)}
      {:else}
        <span class="font-semibold text-dg-danger">{ui.grid.locale.error}</span>
        {#if error instanceof Error}<span class="text-xs text-dg-muted">{error.message}</span>{/if}
        <button type="button" class="rounded-dg bg-dg-accent px-3 py-1 text-dg-accent-text" onclick={retry}>{ui.grid.locale.retry}</button>
      {/if}
    </div>
  </div>
</div>
