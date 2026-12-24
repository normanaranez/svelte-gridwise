<!-- React's `Loading` overlay. `content` is the `loadingState` prop: a snippet or a string (Q2). -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useGridUi } from '../GridContext';
  import Center from './Center.svelte';

  let { content }: { content?: Snippet | string | undefined } = $props();
  const ui = useGridUi();
</script>

<Center label={ui.grid.locale.loading} busy>
  {#if typeof content === 'function'}{@render content()}{:else}{content ?? ui.grid.locale.loading}{/if}
</Center>
