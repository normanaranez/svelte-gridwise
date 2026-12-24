<!-- React's CellErrorBoundary tests render `<CellErrorBoundary><Boom /></CellErrorBoundary>`; this host does it in Svelte. -->
<script lang="ts">
  import CellErrorBoundary from '../../../src/components/Body/CellErrorBoundary.svelte';
  import Boom from './Boom.svelte';

  let {
    fail,
    resetKey,
    throwNull = false,
    onError,
  }: { fail: boolean; resetKey?: unknown; throwNull?: boolean; onError?: (error: unknown) => void } = $props();
</script>

<CellErrorBoundary {resetKey} {onError}>
  <Boom {fail} {throwNull} />
  {#snippet fallback()}<span>fallback</span>{/snippet}
</CellErrorBoundary>
