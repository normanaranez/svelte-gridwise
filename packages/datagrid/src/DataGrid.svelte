<!--
  Phase 1 placeholder: proves the package builds, renders under SSR and keeps TData generic.
  The real component is ported in Phase 4.
-->
<script lang="ts" generics="TData extends RowData">
  import { createTable, FlexRender, tableFeatures, type ColumnDef, type RowData } from '@tanstack/svelte-table';

  const features = tableFeatures({});

  interface Props {
    columns: ColumnDef<typeof features, TData>[];
    data: TData[];
    getRowId?: (row: TData, index: number) => string;
  }

  let { columns, data, getRowId }: Props = $props();

  const table = createTable<typeof features, TData>({
    features,
    get columns() {
      return columns;
    },
    get data() {
      return data;
    },
    // Read the prop when TanStack asks, so a new getRowId is picked up (TanStack's default id is the index).
    getRowId: (row: TData, index: number) => (getRowId ? getRowId(row, index) : String(index)),
  });
</script>

<div role="grid" aria-rowcount={data.length + 1} aria-colcount={columns.length} data-dg-grid>
  {#each table.getHeaderGroups() as group (group.id)}
    <div role="row">
      {#each group.headers as header (header.id)}
        <div role="columnheader">
          {#if !header.isPlaceholder}<FlexRender {header} />{/if}
        </div>
      {/each}
    </div>
  {/each}
  {#each table.getRowModel().rows as row (row.id)}
    <div role="row" data-row-id={row.id}>
      {#each row.getAllCells() as cell (cell.id)}
        <div role="gridcell"><FlexRender {cell} /></div>
      {/each}
    </div>
  {/each}
</div>
