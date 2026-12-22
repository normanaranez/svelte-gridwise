<!--
  Phase 1 spike S2 (e2e/spikes/column-dnd.spec.ts): column drag with @dnd-kit/svelte 0.5 by pointer and keyboard.
  Not in the nav or sitemap; replaced by the real header drag and drag-and-drop e2e in Phase 4/5.
-->
<script lang="ts">
  import { RestrictToHorizontalAxis } from '@dnd-kit/abstract/modifiers';
  import {
    DragDropManager,
    PointerActivationConstraints,
    type DragEndEvent,
    type DragMoveEvent,
    type DragOverEvent,
  } from '@dnd-kit/dom';
  import { DragDropProvider, KeyboardSensor, PointerSensor } from '@dnd-kit/svelte';
  import { onDestroy, onMount } from 'svelte';
  import Header from './Header.svelte';

  let groups = $state<Record<string, string[]>>({ root: ['Name', 'Age', 'City'], contact: ['Email', 'Phone'] });
  let sorted = $state<string | null>(null);
  let drops = $state(0);
  // What dnd-kit did, so each rule has its own evidence (e2e/spikes/column-dnd.spec.ts).
  let starts = $state(0);
  let maxDy = $state(0);
  let targets = $state<string[]>([]);
  let canceled = $state<boolean | null>(null);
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
  // defaults (Enter would lift). A manager built with them binds the right ones from the start; the same props are
  // still passed, because that effect resets the manager to the defaults when they're missing. The provider never
  // destroys a manager it was given, so this page does (tests/contracts/dnd.test.ts).
  const manager = new DragDropManager({ sensors, modifiers });
  onDestroy(() => manager.destroy());

  function onDragStart() {
    starts++;
    maxDy = 0;
    targets = [];
    canceled = null;
  }
  function onDragMove(e: DragMoveEvent) {
    maxDy = Math.max(maxDy, Math.abs(e.operation.transform.y));
  }
  function onDragOver(e: DragOverEvent) {
    const id = e.operation.target?.id;
    if (id != null && !targets.includes(String(id))) targets = [...targets, String(id)];
  }

  const parentOf = (id: string) => Object.keys(groups).find((g) => groups[g]?.includes(id));

  // The order lives in state and changes once, on drop, as React's onDragEnd does.
  function onDragEnd(e: DragEndEvent) {
    drops++;
    canceled = e.canceled;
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
<DragDropProvider {manager} {sensors} {modifiers} {onDragStart} {onDragMove} {onDragOver} {onDragEnd}>
  {#each Object.entries(groups) as [parentId, ids] (parentId)}
    <div class="my-4 flex" data-group={parentId}>
      {#each ids as id, index (id)}
        <Header {id} {index} {parentId} {optimistic} onsort={(h) => (sorted = h)} />
      {/each}
    </div>
  {/each}
</DragDropProvider>
<output data-testid="state">{JSON.stringify(groups)}</output>
<p>
  Sorted: <span data-testid="sorted">{sorted ?? '-'}</span> · Starts: <span data-testid="starts">{starts}</span> · Drops:
  <span data-testid="drops">{drops}</span> · Canceled: <span data-testid="canceled">{canceled ?? '-'}</span> · Max dy:
  <span data-testid="max-dy">{maxDy}</span> · Targets: <span data-testid="targets">{JSON.stringify(targets)}</span>
</p>
