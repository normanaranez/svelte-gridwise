<script lang="ts">
  import { closestCenter } from '@dnd-kit/collision';
  import { OptimisticSortingPlugin, SortableKeyboardPlugin } from '@dnd-kit/dom/sortable';
  import { createSortable } from '@dnd-kit/svelte/sortable';

  let {
    id,
    index,
    parentId,
    optimistic,
    onsort,
  }: { id: string; index: number; parentId: string; optimistic: boolean; onsort: (id: string) => void } = $props();

  // Same rules as Vue's HeaderCell: sibling-only drops, nearest sibling wins, no optimistic DOM moves.
  const sortable = createSortable({
    get id() {
      return id;
    },
    get index() {
      return index;
    },
    get group() {
      return parentId;
    },
    get data() {
      return { parentId };
    },
    get accept() {
      return (source: { data: unknown }) => (source.data as { parentId?: string } | null)?.parentId === parentId;
    },
    collisionDetector: closestCenter,
    get plugins() {
      return optimistic ? [SortableKeyboardPlugin, OptimisticSortingPlugin] : [SortableKeyboardPlugin];
    },
  });
</script>

<div
  {@attach sortable.attach}
  role="columnheader"
  tabindex="0"
  data-header={id}
  data-dragging={sortable.isDragging ? '' : undefined}
  class="w-40 cursor-grab border bg-slate-50 px-3 py-2 select-none data-[dragging]:opacity-50"
  onkeydown={(e) => {
    // Enter sorts; Space is dnd-kit's lift key (KeyboardSensor below).
    if (e.key === 'Enter') onsort(id);
  }}
>
  {id}
</div>
