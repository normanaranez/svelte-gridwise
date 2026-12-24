<!--
  React's `RowDragPreview`: follows the pointer during a pointer drag, saying which row is held and where it will land.
  Screen readers get the same through announcements, so it's hidden from them. Portalled into the grid's portal element.
-->
<script lang="ts">
  import { useGridUi } from '../../components/GridContext';
  import Icon from '../../components/Icon.svelte';
  import { portal } from '../../components/Menu/portal';

  /** Offset from the pointer, so the preview never sits under it (and never hides the row being pointed at). */
  const OFFSET = 12;

  const ui = useGridUi();
  const s = $derived.by(() => {
    const st = ui.rowDrag.state;
    return st && st.mode === 'pointer' && st.x !== undefined && st.y !== undefined && ui.rowDrag.previewText && ui.portal ? st : null;
  });
</script>

{#if s}<div
    {@attach portal(() => ui.portal)}
    aria-hidden="true"
    data-dg-drag-preview=""
    data-drop={s.target?.position}
    class="dg-drag-preview pointer-events-none fixed z-50 flex max-w-72 items-center gap-2 rounded-md border border-dg-border bg-dg-menu px-2.5 py-1.5 text-sm text-dg-text shadow-lg"
    style:left="0"
    style:top="0"
    style:transform="translate({(s.x ?? 0) + OFFSET}px, {(s.y ?? 0) + OFFSET}px)"
  >
    <Icon name="grip" class="size-3.5 shrink-0 text-dg-muted" />
    <span class="truncate">{ui.rowDrag.previewText}</span>
  </div>{/if}
