<!--
  Spike S3 fixture: a grid-shaped element with the grid's hotkey options (React's useGridHotkeys: element target,
  ignoreInputs, no preventDefault from the library, conflictBehavior 'allow', keys from inside this grid's own detail
  panel skipped by target).
-->
<script lang="ts">
  import { createHotkeysAttachment } from '@tanstack/svelte-hotkeys';
  import type { Snippet } from 'svelte';

  let {
    name,
    log,
    detail,
    rebind = false,
    conflictBehavior = 'allow',
  }: {
    name: string;
    log: (entry: string) => void;
    detail?: Snippet;
    /** Binds a second action to Mod+Z on the same target, as a user rebinding an action onto a taken key does. */
    rebind?: boolean;
    conflictBehavior?: 'allow' | 'warn';
  } = $props();

  let body = $state<HTMLElement | null>(null);

  const run = (action: string) => (event: KeyboardEvent) => {
    const panel = (event.target as Element | null)?.closest?.('[data-dg-detail]');
    if (panel && body?.contains(panel)) return;
    event.preventDefault();
    log(`${name}:${action}`);
  };

  // svelte-ignore state_referenced_locally
  const options = { ignoreInputs: true, preventDefault: false, conflictBehavior } as const;
  const keys = createHotkeysAttachment([
    // svelte-ignore state_referenced_locally
    ...(rebind ? [{ hotkey: 'Mod+Z' as const, callback: run('redo'), options }] : []),
    { hotkey: 'ArrowDown', callback: run('down'), options },
    { hotkey: 'Mod+Z', callback: run('undo'), options },
    { hotkey: 'Space', callback: run('toggle'), options },
    // `Shift+/` works at runtime though the display types don't list it; React casts it the same way.
    { hotkey: 'Shift+/' as 'Shift+A', callback: run('help'), options },
  ]);
</script>

<div role="grid" tabindex="-1" aria-label={name} {@attach keys}>
  <div role="rowgroup" bind:this={body}>
    <div role="row">
      <div role="gridcell" tabindex="0">{name} cell</div>
      <div role="gridcell"><input aria-label="{name} input" /></div>
    </div>
    {#if detail}
      <div role="row"><div role="gridcell" data-dg-detail>{@render detail()}</div></div>
    {/if}
  </div>
</div>
