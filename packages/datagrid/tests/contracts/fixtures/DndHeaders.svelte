<!--
  Spike S2 fixture: one provider with the grid's keyboard sensor config and two sortable headers.
  `mode`:
  - 'manager' (default, the grid's pattern): a manager built with the sensors AND the same `sensors` prop. The
    provider's effect re-applies the props to the manager, so both are needed.
  - 'props': no manager. The provider starts with dnd-kit's default sensors and applies the `sensors` prop in an effect
    that runs after the headers bound theirs, so Enter (a default start key) still lifts.
  - 'manager-only': a manager but no `sensors` prop. The provider's effect then resets the manager to the defaults.
  Sortables keep the sensors they bound when they registered, so the reset hits headers added after mount.
  A manager passed in is never destroyed by the provider, so its owner destroys it.
-->
<script lang="ts">
  import { DragDropProvider, KeyboardSensor, PointerSensor } from '@dnd-kit/svelte';
  import { DragDropManager, PointerActivationConstraints } from '@dnd-kit/dom';
  import { onDestroy } from 'svelte';
  import DndHeader from './DndHeader.svelte';

  let {
    onstart,
    onsort,
    mode = 'manager',
    extra = false,
    onmanager,
  }: {
    onstart: (id: string) => void;
    onsort: (id: string) => void;
    mode?: 'manager' | 'props' | 'manager-only';
    /** Adds a third header after mount, like a column the user shows later. */
    extra?: boolean;
    onmanager?: (manager: DragDropManager) => void;
  } = $props();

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
  // svelte-ignore state_referenced_locally
  const manager = mode === 'props' ? undefined : new DragDropManager({ sensors });
  // svelte-ignore state_referenced_locally
  if (manager) onmanager?.(manager);
  onDestroy(() => manager?.destroy());
</script>

<DragDropProvider {manager} sensors={mode === 'manager-only' ? undefined : sensors} onDragStart={(e) => onstart(String(e.operation.source?.id))}>
  <DndHeader id="Name" index={0} {onsort} />
  <DndHeader id="Age" index={1} {onsort} />
  {#if extra}<DndHeader id="City" index={2} {onsort} />{/if}
</DragDropProvider>
