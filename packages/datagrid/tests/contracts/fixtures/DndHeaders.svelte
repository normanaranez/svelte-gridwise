<!--
  Spike S2 fixture: one provider with the grid's keyboard sensor config and two sortable headers.
  `preconfigured` (default) hands DragDropProvider a manager built with the sensors. Without it the provider starts
  with dnd-kit's default sensors and applies the `sensors` prop in an effect that runs after the headers have bound
  theirs, so Enter (a default start key) still lifts.
-->
<script lang="ts">
  import { DragDropProvider, KeyboardSensor, PointerSensor } from '@dnd-kit/svelte';
  import { DragDropManager, PointerActivationConstraints } from '@dnd-kit/dom';
  import DndHeader from './DndHeader.svelte';

  let {
    onstart,
    onsort,
    preconfigured = true,
  }: { onstart: (id: string) => void; onsort: (id: string) => void; preconfigured?: boolean } = $props();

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
  const manager = preconfigured ? new DragDropManager({ sensors }) : undefined;
</script>

<DragDropProvider {manager} {sensors} onDragStart={(e) => onstart(String(e.operation.source?.id))}>
  <DndHeader id="Name" index={0} {onsort} />
  <DndHeader id="Age" index={1} {onsort} />
</DragDropProvider>
