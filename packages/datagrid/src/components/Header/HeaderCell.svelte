<!-- One column header (React's `HeaderCell.tsx`). -->
<script lang="ts">
  import { FlexRender, type RowData } from '@tanstack/svelte-table';
  import { createSortable } from '@dnd-kit/svelte/sortable';
  import { closestCenter } from '@dnd-kit/collision';
  import type { GridHeader } from '../../types';
  import { useGridUi } from '../GridContext';
  import { SORTABLE_PLUGINS, acceptsSibling } from '../../features/dnd/columnDrag';
  import { useDndDescribedBy } from '../../features/dnd/dndAccessibility';
  import { useDropKeys } from '../../features/dnd/dropKeys';
  import { isRenamable, isSystemColumn } from '../../core/columns';
  import SortIndicator from '../../features/sort/SortIndicator.svelte';
  import ResizeHandle from '../../features/resize/ResizeHandle.svelte';
  import Popover from '../Menu/Popover.svelte';
  import HeaderMenu from './HeaderMenu.svelte';
  import RenameInput from './RenameInput.svelte';
  import ColumnFilter from '../../features/filter/ColumnFilter.svelte';
  import Icon from '../Icon.svelte';
  import { stopEvents } from '../../core/stopEvents';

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
  const label = $derived(ui.grid.getLabel(id));
  const filterOpen = $derived(ui.filterOpenFor === id);
  let filterButton = $state<HTMLButtonElement | null>(null);
  let menuButton = $state<HTMLButtonElement | null>(null);
  let menuOpen = $state(false);
  let renaming = $state(false);
  const renamable = $derived(isRenamable(ui.grid.getColumnInfo(id)));
  const canRename = $derived(!!ui.props.columnRenaming && renamable);
  const renamed = $derived(renamable && !!ui.grid.config.columnLabels?.[id]);
  const startRename = () => {
    renaming = true;
  };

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
  const describedBy = useDndDescribedBy();
  const isDragging = $derived(!!sortable.isDragging);
  const over = $derived(!!sortable.isDropTarget && !isDragging);

  const sorted = $derived(column.getIsSorted());
  const canSort = $derived(!isGroup && column.getCanSort());
  const sortIndex = $derived(column.getSortIndex());
  const canFilter = $derived(!isGroup && !isSystem && column.getCanFilter());
  const filtered = $derived(!isGroup && column.getIsFiltered());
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
    // While the column is dragged (keyboard or pointer) Enter is `sortOnDrop`'s, which has already sorted it once, and a
    // keyboard drag's other keys are dnd-kit's (it prevents them).
    if (e.defaultPrevented || isDragging) return;
    if (e.key === 'F2' && canRename) {
      e.preventDefault();
      startRename();
    } else if (e.key === 'Enter' && canSort) {
      e.preventDefault();
      column.toggleSorting(undefined, e.shiftKey);
    } else if (e.key === 'ArrowDown' && e.altKey && canFilter) {
      e.preventDefault();
      ui.setFilterOpenFor(id);
    } else if ((e.key === 'F10' && e.shiftKey) || e.key === 'ContextMenu') {
      e.preventDefault();
      menuOpen = true;
    }
  };
  // Enter on a lifted column sorts it before dnd-kit drops it, as React's handler does (the activator ignores keys
  // mid-drag; Enter is an end key). dnd-kit/dom prevents the key in a document capture listener, so the sort runs from
  // the drag context's window capture listener, which comes first (`dropKeys.ts`, Phase 7 audit M1).
  const registerDropKeys = useDropKeys();
  const sortOnDrop = (el: HTMLElement) =>
    registerDropKeys(el, (e) => {
      if (e.key !== 'Enter' || !isDragging || !canSort) return;
      column.toggleSorting(undefined, e.shiftKey);
    });
  const oncontextmenu = (e: MouseEvent) => {
    if (isSystem) return;
    e.preventDefault();
    menuOpen = true;
  };
</script>

<div
  {@attach !isSystem && sortable.attach}
  {@attach !isSystem && sortOnDrop}
  role="columnheader"
  tabindex="0"
  aria-roledescription={isSystem ? undefined : ui.grid.locale.columnHeaderRoleDescription}
  aria-describedby={isSystem ? undefined : describedBy()}
  aria-disabled={isSystem ? undefined : dragDisabled}
  aria-colindex={colIndex}
  aria-colspan={isGroup ? header.colSpan : undefined}
  aria-sort={ariaSort}
  data-col-id={id}
  data-header-group={isGroup || undefined}
  {onclick}
  {onkeydown}
  {oncontextmenu}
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
    {#if renaming}
      <RenameInput {id} onClose={() => (renaming = false)} />
    {:else}
      <span class="truncate {textAlign[headerAlign]}">
        {#if header.isPlaceholder}{:else if renamed}{label}{:else}<FlexRender {header} />{/if}
      </span>
    {/if}
    <SortIndicator direction={sorted} index={sortIndex} multi={multiSort} />
  </div>
  {#if filtered}
    <span class="shrink-0 text-dg-accent" role="img" aria-label={ui.grid.locale.activeFilters}>
      <Icon name="filter" fill="currentColor" width={12} height={12} />
    </span>
  {/if}
  {#if !renaming && (canFilter || !isSystem)}
    <span
      class="absolute inset-y-0 end-1.5 flex items-center gap-0.5 bg-dg-header ps-1 opacity-0 group-hover/header:opacity-100 focus-within:opacity-100 {menuOpen ||
      filterOpen
        ? 'opacity-100'
        : ''}"
      style:background-color={headerBg}
    >
      <!-- Native stops: dnd-kit's sensors on the header would lift the column on a press or on Space (stopEvents). -->
      {#if canFilter}
        <button
          bind:this={filterButton}
          {@attach stopEvents('pointerdown', 'keydown')}
          type="button"
          aria-label="{ui.grid.locale.filter} {label}"
          aria-haspopup="dialog"
          aria-expanded={filterOpen}
          onclick={(e) => {
            e.stopPropagation();
            ui.setFilterOpenFor(filterOpen ? null : id);
          }}
          class="rounded p-0.5 hover:bg-dg-hover {filtered ? 'text-dg-accent' : 'text-dg-muted'}"
        >
          <Icon name="filter" fill={filtered ? 'currentColor' : 'none'} />
        </button>
      {/if}
      {#if !isSystem}
        <button
          bind:this={menuButton}
          {@attach stopEvents('pointerdown', 'keydown')}
          type="button"
          aria-label={ui.grid.locale.columnMenu(label)}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onclick={(e) => {
            e.stopPropagation();
            menuOpen = !menuOpen;
          }}
          class="rounded p-0.5 text-dg-muted hover:bg-dg-hover"
        >
          <Icon name="menu" />
        </button>
      {/if}
    </span>
  {/if}
  {#if column.getCanResize() && !isSystem}
    <ResizeHandle
      {header}
      label={ui.grid.locale.resizeColumn(ui.grid.getLabel(id))}
      onAutosize={() => ui.autosize(header.getLeafHeaders().map((h) => h.column.id))}
    />
  {/if}
</div>
<HeaderMenu {column} {isGroup} anchor={menuButton} open={menuOpen} onClose={() => (menuOpen = false)} onRename={canRename ? startRename : undefined} />
<Popover
  open={filterOpen}
  anchor={filterButton}
  container={ui.portal}
  onClose={() => ui.setFilterOpenFor(null)}
  label="{ui.grid.locale.filter} {label}"
>
  <ColumnFilter {column} />
</Popover>
