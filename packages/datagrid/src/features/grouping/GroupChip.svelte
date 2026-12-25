<!--
  One group panel chip (React's `GroupChip` in `GroupPanel.tsx`; its own component, as in Vue, because `createSortable`
  needs its own setup). The label is the drag handle; the remove button sits beside it, never inside it.
-->
<script lang="ts">
  import { createSortable } from '@dnd-kit/svelte/sortable';
  import type { CollisionDetector } from '@dnd-kit/abstract';
  import { useGridUi } from '../../components/GridContext';
  import Icon from '../../components/Icon.svelte';
  import { SORTABLE_PLUGINS } from '../dnd/columnDrag';
  import { useDndDescribedBy } from '../dnd/dndAccessibility';

  let {
    id,
    index,
    chip,
    iconSize,
    collision,
    onRemove,
  }: { id: string; index: number; chip: string; iconSize: number; collision: CollisionDetector; onRemove: () => void } = $props();

  const ui = useGridUi();
  const t = $derived(ui.grid.locale);
  const label = $derived(ui.grid.getLabel(id));
  const sortable = createSortable({
    get id() {
      return id;
    },
    get index() {
      return index;
    },
    group: 'group-panel',
    // Keyboard only: the default `OptimisticSortingPlugin` moves DOM nodes Svelte renders (D14).
    plugins: SORTABLE_PLUGINS,
    get collisionDetector() {
      return collision;
    },
  });
  const describedBy = useDndDescribedBy();
  const isDragging = $derived(!!sortable.isDragging);
  const isTarget = $derived(!!sortable.isDropTarget && !isDragging);
</script>

<span
  {@attach sortable.attach}
  data-dg-group-chip={id}
  class="dg-group-chip inline-flex items-center rounded-full border {chip} {isDragging ? 'opacity-40' : ''} {isTarget ? 'ring-2 ring-dg-accent' : ''}"
>
  {#if index > 0}<span aria-hidden="true" class="text-dg-muted">›</span>{/if}
  <span
    {@attach sortable.attachHandle}
    role="button"
    tabindex="0"
    aria-disabled="false"
    aria-pressed={isDragging ? 'true' : undefined}
    aria-roledescription={t.groupChipRoleDescription}
    aria-describedby={describedBy()}
    class="cursor-grab touch-none rounded-dg">{label}</span
  >
  <button type="button" aria-label="{t.ungroup} {label}" class="rounded-full hover:text-dg-danger" onclick={onRemove}
    ><Icon name="close" width={iconSize} height={iconSize} /></button
  >
</span>
