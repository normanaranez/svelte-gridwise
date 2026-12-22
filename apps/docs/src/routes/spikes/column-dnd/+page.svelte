<!--
  Phase 1 spike S2 (e2e/spikes/column-dnd.spec.ts): column drag with @dnd-kit/svelte 0.5 by pointer and keyboard.
  Not in the nav or sitemap; replaced by the real header drag and drag-and-drop e2e in Phase 4/5.
-->
<script lang="ts">
  import { RestrictToHorizontalAxis } from '@dnd-kit/abstract/modifiers';
  import { DragDropManager, PointerActivationConstraints, type DragEndEvent } from '@dnd-kit/dom';
  import { DragDropProvider, KeyboardSensor, PointerSensor } from '@dnd-kit/svelte';
  import { onMount } from 'svelte';
  import Header from './Header.svelte';

  let groups = $state<Record<string, string[]>>({ root: ['Name', 'Age', 'City'], contact: ['Email', 'Phone'] });
  let sorted = $state<string | null>(null);
  let drops = $state(0);
  let optimistic = $state(false);
  onMount(() => {
    optimistic = new URLSearchParams(location.search).has('optimistic');
  });

  const sensors = [
    PointerSensor.configure({ activationConstraints: [new PointerActivationConstraints.Distance({ value: 6 })] }),
    KeyboardSensor.configure({
      keyboardCodes: {
        start: ['Space'],
        cancel: ['Escape'],
        end: ['Space', 'Enter'],
        up: ['ArrowUp'],
        down: ['ArrowDown'],
        left: ['ArrowLeft'],
        right: ['ArrowRight'],
      },
    }),
  ];
  const modifiers = [RestrictToHorizontalAxis];
  // DragDropProvider applies its sensors/modifiers props in an effect that runs after the headers bound dnd-kit's
  // defaults (Enter would lift). A manager built with them binds the right ones from the start (tests/contracts/dnd).
  const manager = new DragDropManager({ sensors, modifiers });

  const parentOf = (id: string) => Object.keys(groups).find((g) => groups[g]?.includes(id));

  // The order lives in state and changes once, on drop, as React's onDragEnd does.
  function onDragEnd(e: DragEndEvent) {
    drops++;
    const { source, target } = e.operation;
    if (e.canceled || !source || !target || source.id === target.id) return;
    const from = parentOf(String(source.id));
    if (!from || from !== parentOf(String(target.id))) return;
    const list = [...(groups[from] ?? [])];
    const a = list.indexOf(String(source.id));
    const b = list.indexOf(String(target.id));
    list.splice(b, 0, ...list.splice(a, 1));
    groups = { ...groups, [from]: list };
  }
</script>

<h1 class="text-2xl font-bold">Spike: column drag</h1>
<DragDropProvider {manager} {sensors} {modifiers} {onDragEnd}>
  {#each Object.entries(groups) as [parentId, ids] (parentId)}
    <div class="my-4 flex" data-group={parentId}>
      {#each ids as id, index (id)}
        <Header {id} {index} {parentId} {optimistic} onsort={(h) => (sorted = h)} />
      {/each}
    </div>
  {/each}
</DragDropProvider>
<output data-testid="state">{JSON.stringify(groups)}</output>
<p>Sorted: <span data-testid="sorted">{sorted ?? '-'}</span> · Drops: <span data-testid="drops">{drops}</span></p>
