<!-- Renders createDataGrid's rows as plain markup, as a headless app would (tests/ssr/headless.test.ts). -->
<script lang="ts" generics="TData extends RowData">
  import type { RowData } from '@tanstack/svelte-table';
  import { createDataGrid, type UseDataGridOptions } from '../../../src';

  let { options }: { options: UseDataGridOptions<TData> } = $props();
  const grid = createDataGrid<TData>(() => options);
</script>

<ul data-status={grid.data.status} data-hydrated={grid.configApi.hydrated}>
  {#each grid.rows as row (row.id)}
    <li data-row-id={row.id}>{String(row.getValue('name'))}</li>
  {/each}
</ul>
