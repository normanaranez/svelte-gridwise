<script lang="ts">
  import { createDataGrid } from '@gridwise/svelte/headless';
  import { personColumns } from './columns';
  import { people } from './mockApi';

  const data = people(20);

  // `createDataGrid` gives you the same state, persistence, sorting and filtering
  // with your own markup. Here: a plain <table>.
  const grid = createDataGrid({ columns: personColumns.slice(0, 6), data, getRowId: (r) => r.id, storageKey: 'headless' });

  const ariaSort = (sorted: false | 'asc' | 'desc') => (sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none');
</script>

<div class="overflow-x-auto">
  <input
    type="search"
    placeholder="Search…"
    aria-label="Search"
    class="mb-2 rounded-md border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
    value={grid.config.globalFilter ?? ''}
    oninput={(e) => grid.actions.setGlobalFilter(e.currentTarget.value)}
  />
  <table class="w-full text-sm">
    <thead>
      <tr>
        {#each grid.table.getVisibleLeafColumns() as col (col.id)}
          {const sorted = $derived(col.getIsSorted())}
          <th class="border-b p-2 text-start" aria-sort={ariaSort(sorted)}>
            <button type="button" onclick={col.getToggleSortingHandler()}>
              {grid.getLabel(col.id)} {sorted === 'asc' ? '▲' : sorted === 'desc' ? '▼' : ''}
            </button>
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each grid.rows as row (row.id)}
        <tr class="odd:bg-zinc-50 dark:odd:bg-zinc-900">
          {#each row.getVisibleCells() as cell (cell.id)}
            <td class="p-2">{String(cell.getValue() ?? '')}</td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
