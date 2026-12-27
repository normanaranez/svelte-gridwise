<!-- React's `FiltersPanel.tsx`: every filterable column with its filter editor. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import { useGridUi } from '../GridContext';
  import ColumnFilter from '../../features/filter/ColumnFilter.svelte';
  import { isSystemColumn } from '../../core/columns';

  const { grid } = useGridUi();
  const columns = $derived(grid.table.getAllLeafColumns().filter((c) => !isSystemColumn(c.id) && c.getCanFilter()));

  // A section opens when its column gets a filter; after that only the user closes it, so emptying a value doesn't.
  const filtered = $derived(columns.filter((c) => c.getIsFiltered()).map((c) => c.id));
  let before = untrack(() => filtered);
  const open = new SvelteSet<string>(before);
  $effect.pre(() => {
    const now = filtered;
    untrack(() => {
      for (const id of now) if (!before.includes(id)) open.add(id);
    });
    before = now;
  });
</script>

{#if columns.length === 0}
  <p class="p-2 text-dg-muted">{grid.locale.noFilterableColumns}</p>
{:else}
  <div class="flex flex-col">
    {#each columns as c (c.id)}
      <details class="border-b border-dg-border" open={open.has(c.id)} ontoggle={(e) => (e.currentTarget.open ? open.add(c.id) : open.delete(c.id))}>
        <summary class="cursor-pointer px-2 py-1.5 font-medium">
          {grid.getLabel(c.id)}
          {#if c.getIsFiltered()}<span class="ms-1.5 inline-block size-2 rounded-full bg-dg-accent" aria-label={grid.locale.activeFilters}></span>{/if}
        </summary>
        <ColumnFilter column={c} active={open.has(c.id)} />
      </details>
    {/each}
  </div>
{/if}
