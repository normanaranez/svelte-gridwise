<!-- Spike S5 fixture: a TanStack table whose cells are a snippet (renderSnippet) and a component (renderComponent). -->
<script lang="ts">
  import { createTable, FlexRender, renderComponent, renderSnippet, tableFeatures, type ColumnDef } from '@tanstack/svelte-table';
  import NameCell from './NameCell.svelte';

  type Person = { id: string; name: string; price: number };
  let { rows }: { rows: Person[] } = $props();

  const features = tableFeatures({});
  const columns: ColumnDef<typeof features, Person>[] = [
    { accessorKey: 'name', header: 'Name', cell: (ctx) => renderComponent(NameCell, { name: String(ctx.getValue()) }) },
    { accessorKey: 'price', header: 'Price', cell: (ctx) => renderSnippet(price, Number(ctx.getValue())) },
  ];
  const table = createTable<typeof features, Person>({
    features,
    columns,
    get data() {
      return rows;
    },
    getRowId: (r) => r.id,
  });
</script>

{#snippet price(value: number)}<strong data-price>${value.toFixed(2)}</strong>{/snippet}

<table>
  <tbody>
    {#each table.getRowModel().rows as row (row.id)}
      <tr>
        {#each row.getAllCells() as cell (cell.id)}
          <td><FlexRender {cell} /></td>
        {/each}
      </tr>
    {/each}
  </tbody>
</table>
