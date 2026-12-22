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
  }: {
    rows: string[];
    mode?: 'items' | 'stalled';
    onsync?: () => void;
  } = $props();

  let scroller = $state<HTMLDivElement | null>(null);
  // Replaces the scroll element from inside (an empty-state swap or a layout change), so no prop changes with it.
  let swap = $state(0);
  // Set together with a swap, so the count and the element change in one flush.
  let override = $state.raw<string[] | null>(null);
  const list = $derived(override ?? rows);

  const virtualizer = createVirtualizer<HTMLDivElement, HTMLDivElement>({
    count: untrack(() => list.length),
    getScrollElement: () => scroller,
    estimateSize: () => 30,
    overscan: 5,
  });

  // Options follow the props and the scroll element: svelte-virtual reads getScrollElement again only inside
  // setOptions, so a replaced element must go through here too. setOptions emits on the store, so read it with get()
  // (no subscription): reading `$virtualizer` here would re-run this effect on every emit, and it would emit again.
  $effect(() => {
    const count = list.length;
    const el = scroller;
    untrack(() => {
      get(virtualizer).setOptions({ count, getScrollElement: () => el });
      onsync?.();
    });
  });

  const instance = $derived($virtualizer);
  const items = $derived(mode === 'items' ? $virtualizer.getVirtualItems() : instance.getVirtualItems());
  const total = $derived(mode === 'items' ? $virtualizer.getTotalSize() : instance.getTotalSize());
</script>

<button onclick={() => swap++}>Swap scroller</button>
<button
  onclick={() => {
    swap++;
    override = rows.slice(0, rows.length / 2);
  }}>Swap scroller and halve rows</button
>
{#key swap}
  <div bind:this={scroller} data-testid="scroller" style="height: 600px; overflow: auto">
    <div style="height: {total}px; position: relative">
      {#each items as item (item.key)}
        <div data-index={item.index} style="position: absolute; top: 0; transform: translateY({item.start}px); height: 30px">
          {list[item.index]}
        </div>
      {/each}
    </div>
  </div>
{/key}
