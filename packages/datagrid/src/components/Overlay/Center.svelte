<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useGridUi } from '../GridContext';

  let { label, busy, children }: { label: string; busy?: boolean; children: Snippet } = $props();
  const ui = useGridUi();
</script>

<div
  role="status"
  aria-live="polite"
  aria-busy={busy}
  aria-label={label}
  class="pointer-events-none sticky start-0 flex w-full items-center justify-center p-8 text-dg-muted {ui.classNames.overlay ?? ''}"
>
  <div class="pointer-events-auto flex flex-col items-center gap-2 text-center">{@render children()}</div>
</div>
