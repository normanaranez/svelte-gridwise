<script lang="ts">
  import { createSortable } from '@dnd-kit/svelte/sortable';

  let { id, index, onsort }: { id: string; index: number; onsort: (id: string) => void } = $props();

  const sortable = createSortable({
    get id() {
      return id;
    },
    get index() {
      return index;
    },
  });
</script>

<div {@attach sortable.attach} role="columnheader" tabindex="0" onkeydown={(e) => e.key === 'Enter' && onsort(id)}>{id}</div>
