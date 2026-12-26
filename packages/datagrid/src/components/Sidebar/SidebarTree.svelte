<!--
  React's `SidebarTree.tsx`: the column tree with visibility, pinning, alignment and drag-to-reorder (same rules as
  the header). A search shows matching columns (and their groups) and turns dragging off.
-->
<script lang="ts" module>
  import type { ColumnNode } from '@gridwise/core';

  export function filterTree(nodes: ColumnNode[], match: (id: string) => boolean): ColumnNode[] {
    return nodes.flatMap((n) => {
      const children = filterTree(n.children, match);
      return match(n.id) || children.length ? [{ ...n, children: match(n.id) ? n.children : children }] : [];
    });
  }
</script>

<script lang="ts">
  import { useGridUi } from '../GridContext';
  import HeaderDndContext from '../../features/dnd/HeaderDndContext.svelte';
  import SidebarTreeLevel from './SidebarTreeLevel.svelte';
  import { toSearchText } from '@gridwise/core';

  let { search }: { search: string } = $props();

  const ui = useGridUi();
  const q = $derived(toSearchText(search.trim()));
  const nodes = $derived(q ? filterTree(ui.grid.columnTree, (id) => toSearchText(ui.grid.getLabel(id)).includes(q)) : ui.grid.columnTree);
</script>

<HeaderDndContext axis="vertical" onMove={(a, o) => ui.grid.actions.moveColumn(a, o)} getLabel={ui.grid.getLabel}>
  <SidebarTreeLevel {nodes} parentId={null} dragDisabled={!!q} />
</HeaderDndContext>
