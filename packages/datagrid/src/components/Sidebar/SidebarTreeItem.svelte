<!--
  One column in the sidebar tree (React's `TreeItem` in `SidebarTree.tsx`): drag grip, visibility, pin, group-by and
  alignment. The grip is dnd-kit's handle and the row its element, as in Vue's port (the same dnd-kit generation).
-->
<script lang="ts">
  import { createSortable } from '@dnd-kit/svelte/sortable';
  import { closestCenter } from '@dnd-kit/collision';
  import type { PinSide } from '../../types';
  import { useGridUi } from '../GridContext';
  import { getLeafIds, type ColumnNode } from '@gridwise/core';
  import { SORTABLE_PLUGINS, acceptsSibling } from '../../features/dnd/columnDrag';
  import { useDndDescribedBy } from '../../features/dnd/dndAccessibility';
  import Icon from '../Icon.svelte';
  import SidebarTreeLevel from './SidebarTreeLevel.svelte';

  let { node, index, dragDisabled }: { node: ColumnNode; index: number; dragDisabled: boolean } = $props();

  const ui = useGridUi();
  const grid = $derived(ui.grid);
  const t = $derived(grid.locale);
  const meta = $derived(grid.getColumnInfo(node.id)?.meta ?? {});
  const label = $derived(grid.getLabel(node.id));
  const leaves = $derived(getLeafIds(node));
  const visibleCount = $derived(leaves.filter((id) => grid.config.columnVisibility[id] !== false).length);
  const allVisible = $derived(visibleCount === leaves.length);
  const mixed = $derived(visibleCount > 0 && visibleCount < leaves.length);
  const isGroup = $derived(node.children.length > 0);
  const pinSide = $derived(grid.actions.getPinSide(node.id));
  const align = $derived(grid.actions.getAlign(node.id));
  const alignTarget = $derived(isGroup ? 'header' : 'cell');
  const currentAlign = $derived(isGroup ? align.headerAlign : align.align);
  const grouping = $derived(grid.config.grouping ?? []);
  const groupedIndex = $derived(grouping.indexOf(node.id));
  const groupLabel = $derived(groupedIndex >= 0 ? `${t.ungroup} ${label}` : t.groupByColumn(label));
  const disabled = $derived(dragDisabled || !grid.actions.canMoveColumn(node.id));

  const sortable = createSortable({
    get id() {
      return node.id;
    },
    get index() {
      return index;
    },
    get group() {
      return `sidebar:${node.parentId ?? 'root'}`;
    },
    get disabled() {
      return disabled;
    },
    get data() {
      return { parentId: node.parentId, kind: 'sidebar' as const };
    },
    get accept() {
      return acceptsSibling(node.parentId);
    },
    collisionDetector: closestCenter,
    plugins: SORTABLE_PLUGINS,
  });
  const describedBy = useDndDescribedBy();
  const isDragging = $derived(!!sortable.isDragging);
  const isOver = $derived(!!sortable.isDropTarget && !isDragging);

  // `indeterminate` is a DOM property only.
  const syncMixed = (el: HTMLInputElement) => {
    el.indeterminate = mixed;
  };
</script>

<li {@attach sortable.attach} style:opacity={isDragging ? 0.5 : 1} class="flex flex-col" aria-label={label}>
  <div class="flex items-center gap-1.5 rounded-dg px-1 py-1 hover:bg-dg-hover {isOver ? 'ring-1 ring-dg-accent' : ''}">
    <!-- React's useSortable attributes, `role="button"` included (Phase 7 audit M2). -->
    <!-- svelte-ignore a11y_no_redundant_roles -->
    <button
      {@attach sortable.attachHandle}
      type="button"
      class="cursor-grab rounded p-0.5 text-dg-muted disabled:cursor-default disabled:opacity-30"
      aria-label={t.dragColumn(label)}
      {disabled}
      role="button"
      tabindex="0"
      aria-disabled={disabled}
      aria-pressed={isDragging ? 'true' : undefined}
      aria-roledescription={t.columnItemRoleDescription}
      aria-describedby={describedBy()}
    >
      <Icon name="grip" />
    </button>
    <!-- Controlled like React's: after the click the box shows the visibility again (Checkbox.svelte, Vue's lesson). -->
    <input
      {@attach syncMixed}
      type="checkbox"
      class="size-4 accent-[var(--dg-accent)]"
      aria-label={t.showColumn(label)}
      checked={allVisible}
      disabled={meta.hideable === false}
      aria-checked={mixed ? 'mixed' : allVisible}
      onclick={(e) => {
        const el = e.currentTarget;
        grid.actions.setVisibility([node.id], !allVisible);
        el.checked = allVisible;
        el.indeterminate = mixed;
      }}
    />
    <span class="flex-1 truncate {isGroup ? 'font-semibold' : ''}">{label}</span>
    {#if node.parentId === null && meta.pinnable !== false}
      <!-- Longer texts in other languages would squeeze the column's name out. -->
      <select
        aria-label="{t.pin} {label}"
        class="h-6 rounded-dg border border-dg-input-border bg-dg-input px-1 text-xs"
        style:max-width="96px"
        value={pinSide || ''}
        onchange={(e) => grid.actions.pinColumn(node.id, (e.currentTarget.value || false) as PinSide | false)}
      >
        <option value="">{t.unpin}</option>
        <option value="left">{t.pinLeft}</option>
        <option value="right">{t.pinRight}</option>
      </select>
    {/if}
    {#if !isGroup && grid.groupingEnabled && ui.props.showGroupPanel}
      <button
        type="button"
        aria-label={groupLabel}
        aria-pressed={groupedIndex >= 0}
        title={groupLabel}
        onclick={() => grid.actions.setGrouping(groupedIndex >= 0 ? grouping.filter((g) => g !== node.id) : [...grouping, node.id])}
        class="rounded p-0.5 {groupedIndex >= 0 ? 'text-dg-accent' : 'text-dg-muted'}"
      >
        <Icon name="group" />
      </button>
    {/if}
    <div role="radiogroup" aria-label="{isGroup ? t.headerAlignment : t.cellAlignment} {label}" class="flex">
      {#each ['left', 'center', 'right'] as const as a (a)}
        <button
          type="button"
          role="radio"
          aria-checked={currentAlign === a}
          aria-label={a === 'left' ? t.alignLeft : a === 'center' ? t.alignCenter : t.alignRight}
          onclick={() => grid.actions.setAlign(node.id, alignTarget, a)}
          class="rounded p-0.5 {currentAlign === a ? 'text-dg-accent' : 'text-dg-muted'}"
        >
          <Icon name={a === 'left' ? 'align-left' : a === 'center' ? 'align-center' : 'align-right'} />
        </button>
      {/each}
    </div>
  </div>
  {#if isGroup}<SidebarTreeLevel nodes={node.children} parentId={node.id} {dragDisabled} />{/if}
</li>
