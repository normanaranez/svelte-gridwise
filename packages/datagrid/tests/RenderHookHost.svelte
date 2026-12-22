<!-- Runs a function during a component's initialisation, so it gets lifecycle, effects and context (renderHook). -->
<script lang="ts">
  let { run }: { run: () => void } = $props();
  // svelte-ignore state_referenced_locally
  run();
</script>
