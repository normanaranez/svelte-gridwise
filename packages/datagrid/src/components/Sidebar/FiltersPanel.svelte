<!-- React's `FiltersPanel.tsx`: every filterable column with its filter editor. -->
<script lang="ts">
  import { useGridUi } from '../GridContext';
  import ColumnFilter from '../../features/filter/ColumnFilter.svelte';
  import { isSystemColumn } from '../../core/columns';

  const { grid } = useGridUi();
  const columns = $derived(grid.table.getAllLeafColumns().filter((c) => !isSystemColumn(c.id) && c.getCanFilter()));
</script>

{#if columns.length === 0}
  <p class="p-2 text-dg-muted">{grid.locale.noFilterableColumns}</p>
{:else}
  <div class="flex flex-col">
    {#each columns as c (c.id)}
      <details class="border-b border-dg-border" open={c.getIsFiltered()}>
        <summary class="cursor-pointer px-2 py-1.5 font-medium">
          {grid.getLabel(c.id)}
          {#if c.getIsFiltered()}<span class="ms-1.5 inline-block size-2 rounded-full bg-dg-accent" aria-label={grid.locale.activeFilters}></span>{/if}
        </summary>
        <ColumnFilter column={c} />
      </details>
    {/each}
  </div>
{/if}
