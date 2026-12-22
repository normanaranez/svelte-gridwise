<script lang="ts">
  import HotkeyGrid from './HotkeyGrid.svelte';

  let { log, appKeys }: { log: (entry: string) => void; appKeys: (key: string) => void } = $props();
</script>

<!-- An app handler above the grids: React's hotkeys never stop it, so neither may these. -->
<div role="presentation" onkeydown={(e) => appKeys(e.key)}>
  <HotkeyGrid name="A" {log} />
  <HotkeyGrid name="B" {log}>
    {#snippet detail()}
      <div tabindex="-1" role="note">Panel text</div>
      <HotkeyGrid name="Inner" {log} />
    {/snippet}
  </HotkeyGrid>
</div>
