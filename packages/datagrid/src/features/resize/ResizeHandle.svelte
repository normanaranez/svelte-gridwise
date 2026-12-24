<!-- React's `ResizeHandle.tsx`: drag handle on a header's trailing edge. Double-click auto-sizes the column(s). -->
<script lang="ts">
  import type { RowData } from '@tanstack/svelte-table';
  import type { GridHeader } from '../../types';

  let { header, label, onAutosize }: { header: GridHeader<RowData>; label: string; onAutosize: () => void } = $props();

  const resizing = $derived(header.column.getIsResizing());
  // Every event stops here so the header never sorts, opens a menu or starts a column drag.
  // `pointerdown` needs a native listener: Svelte delegates `onpointerdown` to the root, which runs after dnd-kit's
  // pointer sensor (a native listener on the header) has already seen the event and started the column drag.
  const stopPointerDown = (node: HTMLElement) => {
    const stop = (e: PointerEvent) => e.stopPropagation();
    node.addEventListener('pointerdown', stop);
    return () => node.removeEventListener('pointerdown', stop);
  };
  const start = (e: MouseEvent | TouchEvent) => {
    e.stopPropagation();
    header.getResizeHandler()(e);
  };
</script>

<!-- React's markup: a pointer-only separator (tabindex -1); keyboard users size columns from the header menu (group 5). -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<div
  {@attach stopPointerDown}
  role="separator"
  aria-orientation="vertical"
  aria-label={label}
  aria-valuenow={header.getSize()}
  tabindex="-1"
  data-resizing={resizing || undefined}
  onmousedown={start}
  ontouchstart={start}
  onclick={(e) => e.stopPropagation()}
  ondblclick={(e) => {
    e.stopPropagation();
    onAutosize();
  }}
  class="absolute inset-y-0 end-0 z-10 w-1.5 cursor-col-resize touch-none select-none hover:bg-dg-accent {resizing ? 'bg-dg-accent' : ''}"
></div>
