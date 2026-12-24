<!-- One level of the sidebar tree (React's `TreeLevel` in `SidebarTree.tsx`); its items are one sortable group. -->
<script lang="ts">
  import type { ColumnNode } from '../../core/columnTree';
  import SidebarTreeItem from './SidebarTreeItem.svelte';

  let { nodes, parentId, dragDisabled }: { nodes: ColumnNode[]; parentId: string | null; dragDisabled: boolean } = $props();
</script>

<ul class={parentId ? 'ms-5 border-s border-dg-border ps-1' : ''} role="group">
  {#each nodes as n, i (n.id)}
    <SidebarTreeItem node={n} index={i} {dragDisabled} />
  {/each}
</ul>
