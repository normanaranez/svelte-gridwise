<!--
  "Group by" drop zone (React's `GroupPanel.tsx`): drag a header here (it lands where it's dropped among the chips), or
  use the header menu. Chips are sortable in their own drag context, by pointer or keyboard; one let go outside the
  panel is ungrouped. The panel registers with the header drag context (it renders inside it, outside the chips' own
  provider), as Vue's does.
-->
<script lang="ts" module>
  export const GROUP_PANEL_ID = '__group_panel__';

  /** Class strings and icon sizes for each `groupPanelSize`; `small` is the original look. */
  const SIZES = {
    small: { text: 'text-xs', chip: 'gap-1 px-2 py-0.5', button: 'px-1.5 py-0.5', icon: 12, lead: 14 },
    medium: { text: 'text-sm', chip: 'gap-1.5 px-2.5 py-1', button: 'px-2 py-1', icon: 14, lead: 16 },
    large: { text: 'text-base', chip: 'gap-1.5 px-3 py-1.5', button: 'px-2.5 py-1.5', icon: 16, lead: 18 },
  } as const;
</script>

<script lang="ts">
  import { onDestroy } from 'svelte';
  import { DragDropProvider, DragOverlay, KeyboardSensor, PointerSensor, createDroppable } from '@dnd-kit/svelte';
  import { Accessibility, DragDropManager, PointerActivationConstraints, defaultPreset, type DragEndEvent } from '@dnd-kit/dom';
  import { closestCenter } from '@dnd-kit/collision';
  import type { CollisionDetector } from '@dnd-kit/abstract';
  import { useGridUi } from '../../components/GridContext';
  import Icon from '../../components/Icon.svelte';
  import GroupChip from './GroupChip.svelte';

  const ui = useGridUi();
  const grid = ui.grid;
  const t = $derived(grid.locale);
  const grouping = $derived(grid.config.grouping ?? []);
  const size = $derived(ui.props.groupPanelSize ?? 'small');
  const s = $derived(SIZES[size]);
  let el: HTMLElement | null = null;
  const droppable = createDroppable({ id: GROUP_PANEL_ID, data: { target: 'group-panel' } });

  let activeId = $state<string | null>(null);
  let outside = $state(false);

  type Operation = DragDropManager['dragOperation'];
  const centre = (op: Pick<Operation, 'shape' | 'position'>) => op.shape?.current.center ?? op.position.current;
  const inside = (point: { x: number; y: number }) => {
    const box = el?.getBoundingClientRect();
    return !box || (point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom);
  };
  const isOutside = (op: Pick<Operation, 'shape' | 'position'>) => !inside(centre(op));
  // Outside the panel nothing is under the chip, so letting go removes it.
  const collision: CollisionDetector = (input) => (isOutside(input.dragOperation) ? null : closestCenter(input));

  const remove = (id: string) => grid.actions.setGrouping(grouping.filter((g) => g !== id));
  const label = (id: unknown) => grid.getLabel(String(id));
  const position = (id: unknown) => grouping.indexOf(String(id)) + 1;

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

  const instructions = {
    get draggable() {
      return t.groupChipInstructions;
    },
  };
  // dnd-kit writes the instructions once, into the element the chips' aria-describedby names; React re-renders them
  // when the locale changes, so update that element in place.
  $effect(() => {
    const text = t.groupChipInstructions;
    const id = el?.querySelector('[aria-describedby]')?.getAttribute('aria-describedby');
    const hidden = id ? document.getElementById(id) : null;
    if (hidden && hidden.textContent !== text) hidden.textContent = text;
  });

  type OperationEvent = { operation: Operation };
  // dnd-kit/dom fires the chip's dragover onto itself in the same tick as dragstart, and its live region writes only the
  // latest announcement, a frame later: "Moved to position n" (where it already is) would replace "Picked up" unheard.
  // React's @dnd-kit/core announces the two in separate renders. So the chip being over its own place right after the
  // lift isn't announced; once it has been over another chip or outside the panel, coming back is.
  let leftHome = false;
  const plugins = [
    ...defaultPreset.plugins.filter((p) => p !== Accessibility),
    Accessibility.configure({
      announcements: {
        dragstart: ({ operation }: OperationEvent) => {
          leftHome = false;
          return t.groupChipPickedUp(label(operation.source?.id));
        },
        dragmove: ({ operation }: OperationEvent) => (isOutside(operation) ? t.groupChipOutside(label(operation.source?.id)) : undefined),
        dragover: ({ operation }: OperationEvent) => {
          const { source, target } = operation;
          // Leaving the panel counts as leaving its place, so coming back to it is announced.
          if (!target) {
            leftHome = true;
            return undefined;
          }
          if (!leftHome && target.id === source?.id) return undefined;
          leftHome = true;
          return t.groupChipMoved(label(source?.id), position(target.id), grouping.length);
        },
        dragend: ({ operation, canceled }: OperationEvent & { canceled: boolean }) => {
          const name = label(operation.source?.id);
          if (canceled) return t.groupChipCancelled(name);
          if (isOutside(operation)) return t.groupChipRemoved(name);
          return operation.target ? t.groupChipDropped(name, position(operation.target.id), grouping.length) : t.groupChipCancelled(name);
        },
      },
      // A getter: dnd-kit reads it when it (re)creates its hidden description, which may be after a locale change.
      screenReaderInstructions: instructions,
    }),
  ];

  // Built with the sensors and plugins, as the header context's is (CLAUDE.md: the provider binds defaults otherwise).
  const manager = new DragDropManager({ sensors, plugins });
  onDestroy(() => manager.destroy());

  const onDragEnd = (e: DragEndEvent) => {
    activeId = null;
    outside = false;
    const { source, target } = e.operation;
    if (e.canceled || !source) return;
    const id = String(source.id);
    if (isOutside(e.operation)) return remove(id);
    if (!target || target.id === source.id) return;
    const next = grouping.filter((g) => g !== id);
    next.splice(grouping.indexOf(String(target.id)), 0, id);
    grid.actions.setGrouping(next);
  };

  const bind = (node: HTMLElement) => {
    el = node;
    const detach = droppable.attach(node);
    return () => {
      detach();
      el = null;
    };
  };
</script>

<div
  {@attach bind}
  role="region"
  aria-label={t.groupBy}
  data-dg-group-panel=""
  data-dg-size={size}
  style:min-height="{ui.props.groupPanelHeight ?? 40}px"
  class="flex flex-wrap items-center gap-1.5 border-b border-dg-border px-2 py-1.5 {s.text} {droppable.isDropTarget ? 'bg-dg-range' : ''}"
>
  <Icon name="group" width={s.lead} height={s.lead} class="shrink-0 text-dg-muted" />
  {#if grouping.length === 0}<span class="text-dg-muted">{t.groupPanelPlaceholder}</span>{/if}
  <DragDropProvider
    {manager}
    {sensors}
    {plugins}
    onDragStart={(e) => (activeId = e.operation.source ? String(e.operation.source.id) : null)}
    onDragMove={(e) => (outside = isOutside(e.operation))}
    {onDragEnd}
  >
    {#each grouping as id, i (id)}
      <GroupChip {id} index={i} chip={s.chip} iconSize={s.icon} {collision} onRemove={() => remove(id)} />
    {/each}
    <DragOverlay dropAnimation={null}>
      {#if activeId}
        <span
          data-dg-group-chip-preview=""
          class="inline-flex items-center rounded-full border bg-dg-menu shadow-dg-menu {s.chip} {s.text} {outside ? 'border-dg-danger text-dg-danger' : 'border-dg-border text-dg-text'}"
        >
          {#if outside}<Icon name="close" width={s.icon} height={s.icon} />{/if}{grid.getLabel(activeId)}
        </span>
      {/if}
    </DragOverlay>
  </DragDropProvider>
  {#if grouping.length}
    <span class="ms-auto flex gap-1">
      <button type="button" class="rounded-dg hover:bg-dg-hover {s.button}" onclick={() => grid.table.toggleAllRowsExpanded(true)}>{t.expandAll}</button>
      <button type="button" class="rounded-dg hover:bg-dg-hover {s.button}" onclick={() => grid.table.toggleAllRowsExpanded(false)}>{t.collapseAll}</button>
    </span>
  {/if}
</div>
