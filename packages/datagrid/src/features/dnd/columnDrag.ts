/**
 * Column drag helpers shared by the header and the sidebar (React's `HeaderDndContext.tsx` exports, as Vue's
 * `<script>` block holds them). `@dnd-kit/svelte` 0.5 has no `SortableContext`: a sortable's `group` and `accept`
 * carry React's sibling-only rule instead (DECISIONS D14).
 */
import { SortableKeyboardPlugin } from '@dnd-kit/dom/sortable';

/** Where a dragged item was let go, for drop zones that care where (the group panel). */
export interface DropRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ColumnDragData {
  parentId: string | null;
  kind: 'header' | 'sidebar';
}

/** The drag data of a column (header or sidebar item); `null` for other draggables and drop targets (the group-by panel). */
export function getDragData(data: unknown): ColumnDragData | null {
  if (typeof data !== 'object' || data === null || !('parentId' in data)) return null;
  return data as ColumnDragData;
}

/** Same-parent rule: a column is a drop target only for its siblings, so a wide group header snaps to a sibling. */
export function acceptsSibling(parentId: string | null) {
  return (source: { data: unknown }) => {
    const d = getDragData(source.data);
    return d !== null && d.parentId === parentId;
  };
}

/**
 * Each sortable's plugins. Its default adds `OptimisticSortingPlugin`, which moves DOM nodes Svelte owns and retargets
 * the drop at the dragged column. React drops on the hovered column, so only the keyboard plugin is kept (D14).
 */
export const SORTABLE_PLUGINS = [SortableKeyboardPlugin];
