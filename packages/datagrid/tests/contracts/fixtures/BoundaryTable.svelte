<!-- Spike S6 fixture: every cell sits in its own <svelte:boundary>, as React's CellErrorBoundary wraps each cell. -->
<script lang="ts">
  import { createTable, FlexRender, renderComponent, renderSnippet, tableFeatures, type ColumnDef } from '@tanstack/svelte-table';
  import PriceCell from './PriceCell.svelte';

  type Row = { id: string; name: string; price: number };
  let { rows, onerror }: { rows: Row[]; onerror: (error: unknown) => void } = $props();

  const features = tableFeatures({});
  const columns: ColumnDef<typeof features, Row>[] = [
    { accessorKey: 'name', header: 'Name', cell: (ctx) => renderSnippet(name, String(ctx.getValue())) },
    { accessorKey: 'price', header: 'Price', cell: (ctx) => renderComponent(PriceCell, { price: Number(ctx.getValue()) }) },
  ];
  const table = createTable<typeof features, Row>({
    features,
    columns,
    get data() {
      return rows;
    },
    getRowId: (r) => r.id,
  });
</script>

{#snippet name(value: string)}
  {#if !value}{(() => {
      throw new Error('empty name');
    })()}{/if}
  <span>{value}</span>
{/snippet}

{#each table.getRowModel().rows as row (row.id)}
  <div role="row">
    {#each row.getAllCells() as cell (cell.id)}
      <div role="gridcell">
        <!-- A new value remounts the boundary, which retries a failed cell (React's resetKey). -->
        {#key cell.getValue()}
          <svelte:boundary {onerror}>
            <FlexRender {cell} />
            {#snippet failed()}<span role="alert">Cell error</span>{/snippet}
          </svelte:boundary>
        {/key}
      </div>
    {/each}
  </div>
{/each}
