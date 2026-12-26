<!--
  React's `CellEditor.tsx`: the editor shown in a cell while it is edited, a built-in input or the column's own
  component (`meta.editor`, a `Component<CellEditorProps>`).
-->
<script lang="ts" generics="TData extends RowData">
  import { untrack } from 'svelte';
  import type { RowData } from '@tanstack/svelte-table';
  import type { EditMove, GridColumnMeta, GridRow } from '../../types';
  import { useGridUi } from '../../components/GridContext';
  import type { EditingInternal } from './useCellEditing.svelte';
  import type { EditorKind } from './editorKind';

  let {
    row,
    columnId,
    meta,
    editor,
    active,
  }: {
    row: GridRow<TData>;
    columnId: string;
    meta: GridColumnMeta;
    editor: EditorKind;
    /** Whether this editor should take focus (the active cell; in row mode, the others don't). */
    active: boolean;
  } = $props();

  const ui = useGridUi<TData>();
  const grid = ui.grid;
  const editing = grid.editing as EditingInternal<TData>;
  const rowId = $derived(row.id);
  const draft = $derived(editing.getDraft(rowId, columnId));
  const error = $derived(editing.getError(rowId, columnId));
  const label = $derived(grid.locale.editCell(grid.getLabel(columnId)));
  const errorId = $props.id();
  let inputEl = $state<HTMLInputElement | HTMLSelectElement | null>(null);
  let wrapperEl = $state<HTMLDivElement | null>(null);
  const initialText = $derived(active ? editing.initialText : undefined);

  // Focus the editor when it becomes the active one. With typed text, the caret goes after it; otherwise select all.
  $effect(() => {
    if (!active) return;
    untrack(() => {
      const el = inputEl ?? wrapperEl?.querySelector<HTMLElement>('input, select, textarea, [tabindex]');
      if (!el) return;
      el.focus({ preventScroll: true });
      if (el instanceof HTMLInputElement && el.type === 'text') {
        if (initialText !== undefined) el.setSelectionRange(el.value.length, el.value.length);
        else el.select();
      }
    });
  });

  // A focusout fired while the editor unmounts (the virtualizer scrolled its row away, Chrome blurs the removed
  // input) must not commit; React's root listener never sees it. Svelte removes the DOM before teardowns run, so the
  // blur is handled a microtask later, once `mounted` is known (CLAUDE.md lessons).
  let mounted = true;
  $effect(() => () => {
    mounted = false;
  });

  const finish = (move: EditMove | 'cancel') => {
    if (move === 'cancel') {
      editing.stop({ cancel: true });
      ui.focusCell(rowId, columnId);
      return;
    }
    if (editing.mode === 'row' && (move === 'next' || move === 'previous')) {
      ui.moveRowEditor(rowId, columnId, move);
      return;
    }
    editing.commit(move);
  };

  const onkeydown = (e: KeyboardEvent) => {
    // Keys typed in an editor never reach the grid's navigation (the grid's hotkeys skip a stopped event, D11).
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      finish('cancel');
    } else if (e.key === 'Enter' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      finish(e.shiftKey ? 'up' : 'down');
    } else if (e.key === 'Tab') {
      e.preventDefault();
      finish(e.shiftKey ? 'previous' : 'next');
    }
  };

  // Blur commits, unless focus stays in this cell (or, in row mode, in this row).
  const onfocusout = (e: FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    const wrapper = wrapperEl;
    if (next && wrapper?.contains(next)) return;
    const rowEl = wrapper?.closest('[role="row"]');
    queueMicrotask(() => {
      if (!mounted) return;
      if (editing.mode === 'row') {
        // The row's detail panel lives inside the row element but isn't part of the row edit. Only this row's panel
        // counts: a grid nested in an outer grid's panel has that panel around all of it.
        const panel = (next as Element | null)?.closest?.('[data-dg-detail]');
        if (next && rowEl?.contains(next) && !(panel && rowEl.contains(panel))) return;
      }
      const a = editing.active;
      if (!a) return;
      if (editing.mode === 'row' || (a.rowId === rowId && a.columnId === columnId)) editing.commit('none');
    });
  };

  const set = (value: unknown) => editing.setDraft(rowId, columnId, value);
  const options = $derived(meta.editorOptions ?? []);
  const selectIndex = $derived(options.findIndex((o) => Object.is(o.value, draft)));
  const className = $derived(`dg-editor ${ui.classNames.editor ?? ''}`);
</script>

<div bind:this={wrapperEl} class="dg-editor-wrap" role="presentation" {onkeydown} {onfocusout}>
  {#if typeof editor !== 'string'}
    {const Custom = $derived(editor)}
    <Custom
      value={draft}
      row={row.original}
      {columnId}
      onChange={set}
      onCommit={(move?: EditMove) => finish(move ?? 'none')}
      onCancel={() => finish('cancel')}
      {...error ? { error } : {}}
      {...meta.editorOptions ? { options: meta.editorOptions } : {}}
      ariaLabel={label}
      {...initialText !== undefined ? { initialText } : {}}
    />
  {:else if editor === 'select'}
    <select
      bind:this={inputEl}
      aria-label={label}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      class={className}
      value={selectIndex < 0 ? '' : String(selectIndex)}
      onchange={(e) => {
        const option = options[Number(e.currentTarget.value)];
        if (!option) return;
        set(option.value);
        if (editing.mode === 'row') return;
        editing.commit('none');
        ui.focusCell(rowId, columnId);
      }}
    >
      {#if selectIndex < 0}<option value="" disabled></option>{/if}
      {#each options as o, i (i)}
        <option value={String(i)}>{o.label}</option>
      {/each}
    </select>
  {:else}
    <input
      bind:this={inputEl}
      aria-label={label}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      class={className}
      type={editor === 'date' ? 'date' : 'text'}
      inputmode={editor === 'number' ? 'decimal' : undefined}
      value={String(draft ?? '')}
      oninput={(e) => set(e.currentTarget.value)}
    />
  {/if}
  {#if error}
    <div id={errorId} class="dg-edit-msg">{error}</div>
  {/if}
</div>
