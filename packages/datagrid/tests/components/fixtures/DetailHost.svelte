<!-- React's MasterDetail tests render a `<DataGrid>` inside `renderDetail`; createRawSnippet can't mount components, so
     this host renders the outer grid with a renderDetail snippet holding the nested grid. -->
<script lang="ts" generics="TData extends RowData">
  import DataGrid from '../../../src/DataGrid.svelte';
  import type { RowData } from '@tanstack/svelte-table';
  import type { DataGridProps } from '../../../src';

  let { nested, ...outer }: Omit<DataGridProps<TData>, 'renderDetail'> & { nested: DataGridProps<TData> } = $props();
</script>

<DataGrid {...outer}>
  {#snippet renderDetail()}
    <DataGrid {...nested} />
  {/snippet}
</DataGrid>
