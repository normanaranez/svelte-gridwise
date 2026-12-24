<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useGridUi } from '../GridContext';

  let { label, busy, children }: { label: string; busy?: boolean; children: Snippet } = $props();
  const ui = useGridUi();
</script>

<!--
  Inside a row and a cell, unlike React's: the overlay sits in the grid element, whose children must be rows, so a
  bare status failed axe's aria-required-children on every empty or loading grid (DECISIONS D45).
-->
<div role="row" class="pointer-events-none sticky start-0 w-full">
  <div role="gridcell">
    <div
      role="status"
      aria-live="polite"
      aria-busy={busy}
      aria-label={label}
      class="flex w-full items-center justify-center p-8 text-dg-muted {ui.classNames.overlay ?? ''}"
    >
      <div class="pointer-events-auto flex flex-col items-center gap-2 text-center">{@render children()}</div>
    </div>
  </div>
</div>
