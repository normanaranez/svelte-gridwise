<!--
  Phase 1 spike S1 (e2e/spikes/virtualizer.spec.ts). Not in the nav or sitemap; replaced by the real virtualization
  page and e2e in Phase 4/5.
-->
<script lang="ts">
  import { createVirtualizer } from '@tanstack/svelte-virtual';
  import { untrack } from 'svelte';
  import { get } from 'svelte/store';

  let count = $state(10_000);
  let prefix = $state('Row');
  const rows = $derived(Array.from({ length: count }, (_, i) => `${prefix} ${i}`));
  let scroller = $state<HTMLDivElement | null>(null);

  const virtualizer = createVirtualizer<HTMLDivElement, HTMLDivElement>({
    count: untrack(() => rows.length),
    getScrollElement: () => scroller,
    estimateSize: () => 30,
    overscan: 5,
  });

  // svelte-virtual reads getScrollElement again only inside setOptions, so the element goes through here too
  // (tests/contracts/virtualizer.test.ts). get() inside untrack: a subscription here would loop.
  $effect(() => {
    const n = rows.length;
    const el = scroller;
    untrack(() => get(virtualizer).setOptions({ count: n, getScrollElement: () => el }));
  });

  const items = $derived($virtualizer.getVirtualItems());
  const total = $derived($virtualizer.getTotalSize());
</script>

<h1 class="text-2xl font-bold">Spike: virtualizer</h1>
<div class="my-2 flex gap-2">
  <button class="rounded border px-2" onclick={() => (prefix = prefix === 'Row' ? 'New' : 'Row')}>Replace data</button>
  <button class="rounded border px-2" onclick={() => (count = count === 10_000 ? 50 : 10_000)}>Toggle count</button>
</div>
<div bind:this={scroller} data-testid="scroller" style="height: 600px; overflow: auto" class="border">
  <div style="height: {total}px; position: relative">
    {#each items as item (item.key)}
      <div
        data-index={item.index}
        style="position: absolute; top: 0; left: 0; right: 0; height: 30px; transform: translateY({item.start}px)"
      >
        {rows[item.index]}
      </div>
    {/each}
  </div>
</div>
