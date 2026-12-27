<!--
  dnd-kit context for reordering columns (React's `ColumnDndContext`). `onMove` applies the move rules and returns
  false when a drop is not allowed; the screen-reader announcement then says the move was cancelled.
-->
<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';
  import { DragDropProvider, DragOverlay, KeyboardSensor, PointerSensor } from '@dnd-kit/svelte';
  import { Accessibility, DragDropManager, PointerActivationConstraints, defaultPreset, type DragEndEvent, type DragStartEvent } from '@dnd-kit/dom';
  import { DndAnnouncer, setDndDescribedBy } from './dndAccessibility';
  import { setDropKeys } from './dropKeys';
  import DndLiveRegion from './DndLiveRegion.svelte';
  import { RestrictToHorizontalAxis, RestrictToVerticalAxis } from '@dnd-kit/abstract/modifiers';
  import { getDragData, type DropRect } from './columnDrag';
  import { useGridUi } from '../../components/GridContext';

  let {
    onMove,
    getLabel,
    axis,
    children,
  }: {
    onMove: (activeId: string, overId: string, dropRect?: DropRect | null) => boolean;
    getLabel: (id: string) => string;
    axis: 'horizontal' | 'vertical' | 'free';
    children: Snippet;
  } = $props();

  const ui = useGridUi();
  const t = $derived(ui.grid.locale);
  let activeId = $state<string | null>(null);
  const label = (id: unknown) => getLabel(String(id));

  const sensors = [
    PointerSensor.configure({ activationConstraints: [new PointerActivationConstraints.Distance({ value: 6 })] }),
    // Enter is reserved for sorting on headers; Space picks a column up.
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

  type OperationEvent = { operation: DragDropManager['dragOperation'] };
  const sameParent = (a: unknown, b: unknown) => {
    const da = getDragData(a);
    const db = getDragData(b);
    return !!da && !!db && da.parentId === db.parentId;
  };

  // React's accessibility with `container: portal` (dndAccessibility.ts): instructions and live region in the grid.
  const uid = $props.id();
  const describedById = `DndDescribedBy-${uid}`;
  setDndDescribedBy(() => describedById);
  setDropKeys();
  let announcement = $state('');

  // dnd-kit/dom fires the header's dragover onto itself in the same tick as dragstart, so "is over <itself>" would
  // replace "Picked up" before the live region updated (React's @dnd-kit/core announces both, in separate renders).
  // So that first self-over isn't announced; coming back to it later is (D49, as GroupPanel).
  let leftHome = false;
  const plugins = [
    ...defaultPreset.plugins.filter((p) => p !== Accessibility),
    DndAnnouncer.configure({
      announce: (text: string) => (announcement = text),
      announcements: {
        dragstart: ({ operation }: OperationEvent) => {
          leftHome = false;
          return t.columnDragPickedUp(label(operation.source?.id));
        },
        dragover: ({ operation }: OperationEvent) => {
          const { source, target } = operation;
          const name = label(source?.id);
          if (!leftHome && target && target.id === source?.id) return undefined;
          leftHome = true;
          if (!target) return t.columnDragNoTarget(name);
          if (getDragData(target.data) === null) return t.columnDragOverGroupPanel(name);
          return sameParent(source?.data, target.data)
            ? t.columnDragOver(name, label(target.id))
            : t.columnDragOutsideGroup(name);
        },
        dragend: ({ operation, canceled }: OperationEvent & { canceled: boolean }) => {
          const name = label(operation.source?.id);
          if (canceled) return t.columnDragCancelled(name);
          if (!operation.target) return t.columnDropCancelled;
          if (getDragData(operation.target.data) === null) return t.columnDroppedOnGroupPanel(name);
          return t.columnDropped(name, label(operation.target.id));
        },
      },
    }),
  ];

  const modifiers = $derived(axis === 'free' ? [] : [axis === 'horizontal' ? RestrictToHorizontalAxis : RestrictToVerticalAxis]);

  // The provider applies its sensors/modifiers/plugins props in an effect that runs after the headers bound dnd-kit's
  // defaults (Enter would lift): a manager built with them binds the right ones from the start, and the same props are
  // still passed, because that effect resets the manager to the defaults without them. The provider never destroys a
  // manager it was given (CLAUDE.md, tests/contracts/dnd.test.ts).
  // svelte-ignore state_referenced_locally
  const manager = new DragDropManager({ sensors, plugins, modifiers });
  onDestroy(() => manager.destroy());

  const onDragStart = (e: DragStartEvent) => {
    activeId = e.operation.source ? String(e.operation.source.id) : null;
  };
  const onDragEnd = (e: DragEndEvent) => {
    activeId = null;
    const { source, target } = e.operation;
    if (e.canceled || !source || !target || source.id === target.id) return;
    onMove(String(source.id), String(target.id), e.operation.shape?.current.boundingRectangle ?? null);
  };
</script>

<DragDropProvider {manager} {sensors} {plugins} {modifiers} {onDragStart} {onDragEnd}>
  {@render children()}
  <DndLiveRegion
    {describedById}
    liveRegionId="DndLiveRegion-{uid}"
    instructions={t.columnDragInstructions}
    {announcement}
  />
  <DragOverlay dropAnimation={null}>
    {#if activeId}
      <div class="rounded-dg bg-dg-menu px-3 py-1.5 font-semibold text-dg-text shadow-dg-menu">{getLabel(activeId)}</div>
    {/if}
  </DragOverlay>
</DragDropProvider>
