<!--
  One body cell (React's `Cell.tsx`). React memoizes cells and passes state in as props; here the props are the same
  and Svelte updates only what they touch.
-->
<script lang="ts">
  import { FlexRender, type RowData } from '@tanstack/svelte-table';
  import type { GridCell } from '../../types';
  import { useGridUi } from '../GridContext';
  import CellErrorBoundary from './CellErrorBoundary.svelte';
  import { formatValue } from '../../core/format';
  import { isSystemColumn } from '../../core/columns';
  import CellEditor from '../../features/editing/CellEditor.svelte';
  import type { EditingInternal } from '../../features/editing/useCellEditing.svelte';

  const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
  const textAlign = { left: 'text-start', center: 'text-center', right: 'text-end' } as const;

  let {
    cell,
    align,
    colIndex,
    selected,
    focused,
    edges,
    rowHeight,
    width,
    bg,
    editable,
    editing,
    editorActive,
    editStatus,
    editError,
    fillCorner,
    fillPreview,
  }: {
    cell: GridCell<RowData>;
    align: 'left' | 'center' | 'right';
    /** `aria-colindex`. */
    colIndex: number | undefined;
    selected: boolean;
    focused: boolean;
    edges: { top: boolean; bottom: boolean; left: boolean; right: boolean } | null;
    rowHeight: number | undefined;
    width: number;
    /** `meta.cellBgColor` resolved for this cell. */
    bg?: string | undefined;
    /** Editing state as props, so only the affected cells update. */
    editable?: boolean | undefined;
    /** An editor is open in this cell; `editorActive` when it should hold focus. */
    editing?: boolean | undefined;
    editorActive?: boolean | undefined;
    editStatus?: 'saving' | 'saved' | undefined;
    editError?: string | undefined;
    /** This cell shows the fill handle. */
    fillCorner?: boolean | undefined;
    /** A fill drag would write into this cell. */
    fillPreview?: boolean | undefined;
  } = $props();

  const ui = useGridUi();
  const column = $derived(cell.column);
  const info = $derived(ui.grid.getColumnInfo(column.id));
  const hasRenderer = $derived(isSystemColumn(column.id) || (info?.def as { cell?: unknown } | undefined)?.cell !== undefined);
  const value = $derived(cell.getValue());
  const edit = ui.grid.editing as EditingInternal<RowData>;
  const editor = $derived(editable ? edit.editorOf(column.id) : undefined);
  const checkbox = $derived(editor === 'checkbox' && !hasRenderer);
  const showEditor = $derived(!!editing && !!editor && editor !== 'checkbox');

  const onmousedown = (e: MouseEvent) => {
    if (e.button !== 0 || isSystemColumn(column.id)) return;
    cell.getSelectionStartHandler()(e);
  };
  const onmouseenter = (e: MouseEvent) => {
    if (ui.fill.dragging) ui.fill.over(cell.row.id, column.id);
    else if (ui.grid.table._isSelectingCells) cell.getSelectionExtendHandler()(e);
  };
  // A checkbox column with its own cell renderer has no checkbox to click: double-click toggles it.
  const ondblclick = () => {
    if (!editable || checkbox || editing) return;
    if (editor === 'checkbox' && edit.mode === 'cell') edit.toggle(cell.row.id, column.id);
    else edit.start(cell.row.id, column.id);
  };
  const onclick = (e: MouseEvent) => ui.props.onCellClick?.({ row: cell.row, columnId: column.id, value, event: e });
  const oncontextmenu = (e: MouseEvent) => {
    if (ui.props.onCellContextMenu) {
      e.preventDefault();
      ui.props.onCellContextMenu({ row: cell.row, columnId: column.id, value, event: e });
    }
    if (ui.props.cellContextMenu && !isSystemColumn(column.id)) {
      e.preventDefault();
      // Outside the selected range, the menu is about this cell: make it the focused one.
      if (!selected) ui.grid.table.setFocusedCell(cell.row.id, column.id);
      ui.openCellMenu({ rowId: cell.row.id, columnId: column.id, anchor: e.currentTarget as HTMLElement });
    }
  };
</script>

<!-- Cells take keys through the grid's keyboard navigation (roving tabindex), as in React. -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<div
  role="gridcell"
  aria-colindex={colIndex}
  aria-selected={selected || undefined}
  data-col-id={column.id}
  data-range={selected || undefined}
  data-focused={focused || undefined}
  data-edge-top={edges?.top || undefined}
  data-edge-bottom={edges?.bottom || undefined}
  data-edge-start={edges?.left || undefined}
  data-edge-end={edges?.right || undefined}
  tabindex={focused ? 0 : -1}
  data-editing={(editing && editor !== 'checkbox') || undefined}
  data-edit-status={editStatus === 'saving' ? 'saving' : undefined}
  data-edit-error={editError ? true : undefined}
  data-fill={fillPreview || undefined}
  data-bg={bg ? true : undefined}
  aria-busy={editStatus === 'saving' || undefined}
  aria-invalid={editError && !editing ? true : undefined}
  onmousedown={editing ? undefined : onmousedown}
  {ondblclick}
  {onmouseenter}
  {onclick}
  {oncontextmenu}
  class="dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border {justify[align]}{fillCorner ? ' relative' : ''} {ui.classNames.cell ?? ''}"
  style:width="{width}px"
  style:min-height={rowHeight === undefined ? undefined : `${rowHeight}px`}
  style:--dg-cell-bg={bg}
>
  <!-- Children flush against the tags: Svelte keeps whitespace between them in textContent (CLAUDE.md lessons). -->
  {#if showEditor && editor}<CellEditor row={cell.row} columnId={column.id} meta={info?.meta ?? {}} {editor} active={!!editorActive} />{:else}<div
      class="dg-cell-content min-w-0 truncate {textAlign[align]}"
    >{#if checkbox}<input
          type="checkbox"
          tabindex={-1}
          class="cursor-pointer accent-dg-accent"
          aria-label={ui.grid.locale.editCell(ui.grid.getLabel(column.id))}
          checked={!!(editing ? edit.getDraft(cell.row.id, column.id) : value)}
          onchange={(e) => {
            edit.toggle(cell.row.id, column.id);
            // Controlled, as React's: the value follows the grid's state, not the click (Vue's lesson: never cancel the
            // click, re-sync after the update instead).
            const box = e.currentTarget;
            queueMicrotask(() => (box.checked = !!(editing ? edit.getDraft(cell.row.id, column.id) : cell.getValue())));
          }}
          onmousedown={(e) => e.stopPropagation()}
        />{:else if hasRenderer}<CellErrorBoundary
          resetKey={value}
          onError={(error) => ui.onRenderError?.(error, { rowId: cell.row.id, columnId: column.id })}
          ><FlexRender {cell} />{#snippet fallback()}<span
              class="text-dg-danger"
              role="img"
              aria-label={ui.grid.locale.renderError}
              title={ui.grid.locale.renderError}>⚠ {ui.grid.locale.renderError}</span
            >{/snippet}</CellErrorBoundary
        >{:else}{formatValue(value, cell.row.original, column.columnDef.meta, ui.grid.locale.code)}{/if}</div
    >{/if}{#if fillCorner}<!-- Mouse only: the keyboard fills with Mod+D. --><span
      aria-hidden="true"
      data-dg-fill-handle=""
      onmousedown={ui.fill.start}
      class="dg-fill-handle absolute end-0 bottom-0 z-10 size-[7px] cursor-crosshair border border-dg-bg bg-dg-accent {ui.classNames.fillHandle ?? ''}"
    ></span>{/if}{#if editError && !editing}<span class="ms-1 shrink-0 text-dg-danger" role="img" aria-label={editError} title={editError}>⚠</span>{/if}
</div>
