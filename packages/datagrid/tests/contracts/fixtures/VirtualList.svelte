<!--
  Spike S1 fixture: @tanstack/svelte-virtual returns a store that re-emits the same mutated Virtualizer.
  `mode="items"` derives what it renders from `$virtualizer.getVirtualItems()` (the pattern the grid will use);
  `mode="stalled"` first takes `$derived($virtualizer)`, which compares the same object by identity and stops updating.
-->
<script lang="ts">
  import { createVirtualizer } from '@tanstack/svelte-virtual';
  import { untrack } from 'svelte';
  import { get } from 'svelte/store';

  let {
    rows,
    mode = 'items',
    onsync,
  }: { rows: string[]; mode?: 'items' | 'stalled'; onsync?: () => void } = $props();

  let scroller = $state<HTMLDivElement | null>(null);

  const virtualizer = createVirtualizer<HTMLDivElement, HTMLDivElement>({
    count: untrack(() => rows.length),
    getScrollElement: () => scroller,
    estimateSize: () => 30,
    overscan: 5,
  });

  // Options follow the props. setOptions emits on the store, so read it with get() (no subscription): reading
  // `$virtualizer` here would re-run this effect on every emit, and it would emit again.
  $effect(() => {
    const count = rows.length;
    untrack(() => {
      get(virtualizer).setOptions({ count });
      onsync?.();
    });
  });

  const instance = $derived($virtualizer);
  const items = $derived(mode === 'items' ? $virtualizer.getVirtualItems() : instance.getVirtualItems());
  const total = $derived(mode === 'items' ? $virtualizer.getTotalSize() : instance.getTotalSize());
</script>

<div bind:this={scroller} data-testid="scroller" style="height: 600px; overflow: auto">
  <div style="height: {total}px; position: relative">
    {#each items as item (item.key)}
      <div data-index={item.index} style="position: absolute; top: 0; transform: translateY({item.start}px); height: 30px">
        {rows[item.index]}
      </div>
    {/each}
  </div>
</div>
