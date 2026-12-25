<!--
  React's `@dnd-kit/core` `Accessibility` with `container: portal`: a drag context's screen-reader instructions
  (`HiddenText`) and its live region (`LiveRegion`), rendered into the grid's portal element once it exists (client
  only, as React's portal). Each is the only node of its own block (`portal.ts`).
-->
<script lang="ts">
  import { useGridUi } from '../../components/GridContext';
  import { portal } from '../../components/Menu/portal';

  let { describedById, liveRegionId, instructions, announcement }: { describedById: string; liveRegionId: string; instructions: string; announcement: string } =
    $props();

  const ui = useGridUi();
</script>

{#if ui.portal}<div {@attach portal(() => ui.portal)} id={describedById} style="display: none">{instructions}</div>{/if}
{#if ui.portal}<div
    {@attach portal(() => ui.portal)}
    id={liveRegionId}
    style="position: fixed; top: 0; left: 0; width: 1px; height: 1px; margin: -1px; border: 0; padding: 0; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(100%); white-space: nowrap"
    role="status"
    aria-live="assertive"
    aria-atomic="true">{announcement}</div
  >{/if}
