<!--
  One column header (React's `HeaderCell.tsx`). Parts that arrive with later feature groups (Phase 4): the filter
  button, filter popover and filter mark (group 3), the column menu button and menu (group 5). Their parity rows stay
  open until then (FEATURE_PARITY §7).
-->
<script lang="ts">
  import { FlexRender, type RowData } from '@tanstack/svelte-table';
  import { createSortable } from '@dnd-kit/svelte/sortable';
  import { closestCenter } from '@dnd-kit/collision';
  import type { GridHeader } from '../../types';
  import { useGridUi } from '../GridContext';
  import { SORTABLE_PLUGINS, acceptsSibling } from '../../features/dnd/columnDrag';
  import { isSystemColumn } from '../../core/columns';
  import SortIndicator from '../../features/sort/SortIndicator.svelte';
  import ResizeHandle from '../../features/resize/ResizeHandle.svelte';

  const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
  const textAlign = { left: 'text-start', center: 'text-center', right: 'text-end' } as const;

  let {
    header,
    rowSpan,
    colIndex,
    dragDisabled,
    parentId,
  }: {
    header: GridHeader<RowData>;
    /** Number of header rows this cell spans (leaf columns span the remaining rows). */
    rowSpan: number;
    /** `aria-colindex`. */
    colIndex: number | undefined;
    /** Sibling-group drag & drop is disabled while the column is locked or not movable. */
    dragDisabled: boolean;
    parentId: string | null;
  } = $props();

  const ui = useGridUi();
  const column = $derived(header.column);
  const id = $derived(column.id);
  const isGroup = $derived(header.subHeaders.length > 0 || column.columns.length > 0);
  const isSystem = $derived(isSystemColumn(id));
  const headerAlign = $derived(ui.grid.actions.getAlign(id).headerAlign);
  const headerBg = $derived(column.columnDef.meta?.headerBgColor);

  // System columns never register, so dnd-kit adds nothing to them (React doesn't spread its attributes either).
  const sortable = createSortable({
    get id() {
      return id;
    },
    get index() {
      return header.index;
    },
    get group() {
      return parentId ?? 'root';
    },
    get disabled() {
      return dragDisabled || isSystem;
    },
    get data() {
      return { parentId, kind: 'header' as const };
    },
    get accept() {
      return acceptsSibling(parentId);
    },
    // React's `siblingCollision`: the nearest sibling wins, even in another header row.
    collisionDetector: closestCenter,
    plugins: SORTABLE_PLUGINS,
  });
  const isDragging = $derived(!!sortable.isDragging);
  const over = $derived(!!sortable.isDropTarget && !isDragging);

  const sorted = $derived(column.getIsSorted());
  const canSort = $derived(!isGroup && column.getCanSort());
  const sortIndex = $derived(column.getSortIndex());
  const multiSort = $derived(ui.grid.config.sorting.length > 1);
  const ariaSort = $derived(sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : canSort ? 'none' : undefined);

  // Spanning rows: grow upwards over the placeholders above (painted on top of them, as `relative` comes later).
  const spanHeight = $derived(rowSpan > 1 ? `${ui.headerHeight * rowSpan}px` : undefined);
  const spanMargin = $derived(rowSpan > 1 ? `${-ui.headerHeight * (rowSpan - 1)}px` : undefined);

  const onclick = (e: MouseEvent) => {
    if (!canSort) return;
    column.getToggleSortingHandler()?.(e);
  };
  const onkeydown = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    // dnd-kit's keyboard sensor owns the keys while a column is picked up (Enter drops it, not sorts).
    if (e.defaultPrevented || isDragging) return;
    if (e.key === 'Enter' && canSort) {
      e.preventDefault();
      column.toggleSorting(undefined, e.shiftKey);
    }
  };
</script>

<div
  {@attach !isSystem && sortable.attach}
  role="columnheader"
  tabindex="0"
  aria-roledescription={isSystem ? undefined : 'sortable column header'}
  aria-colindex={colIndex}
  aria-colspan={isGroup ? header.colSpan : undefined}
  aria-sort={ariaSort}
  data-col-id={id}
  data-header-group={isGroup || undefined}
  {onclick}
  {onkeydown}
  class="dg-cell group/header relative flex h-full shrink-0 items-center gap-1 border-e border-b border-dg-border bg-dg-header text-dg-header-text select-none {canSort
    ? 'cursor-pointer'
    : ''} {over ? 'bg-dg-hover' : ''} {ui.classNames.headerCell ?? ''}"
  style:height={spanHeight}
  style:margin-top={spanMargin}
  style:width="{header.getSize()}px"
  style:opacity={isDragging ? 0.5 : 1}
  style:font-weight="var(--dg-header-font-weight)"
  style:background-color={headerBg && !over ? headerBg : undefined}
>
  {#if over}<span aria-hidden="true" class="absolute inset-y-1 start-0 w-0.5 rounded bg-dg-accent"></span>{/if}
  <div class="flex min-w-0 flex-1 items-center gap-1 {justify[headerAlign]}">
    <span class="truncate {textAlign[headerAlign]}">
      {#if !header.isPlaceholder}<FlexRender {header} />{/if}
    </span>
    <SortIndicator direction={sorted} index={sortIndex} multi={multiSort} />
  </div>
  {#if column.getCanResize() && !isSystem}
    <ResizeHandle
      {header}
      label={ui.grid.locale.resizeColumn(ui.grid.getLabel(id))}
      onAutosize={() => ui.autosize(header.getLeafHeaders().map((h) => h.column.id))}
    />
  {/if}
</div>
