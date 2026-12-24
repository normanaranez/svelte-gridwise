<!-- React's CellErrorBoundary tests render `<CellErrorBoundary><Boom /></CellErrorBoundary>`; this host does it in Svelte. -->
<script lang="ts">
  import CellErrorBoundary from '../../../src/components/Body/CellErrorBoundary.svelte';
  import Boom from './Boom.svelte';

  let { fail, resetKey, throwNull = false }: { fail: boolean; resetKey?: unknown; throwNull?: boolean } = $props();
</script>

<CellErrorBoundary {resetKey}>
  <Boom {fail} {throwNull} />
  {#snippet fallback()}<span>fallback</span>{/snippet}
</CellErrorBoundary>
