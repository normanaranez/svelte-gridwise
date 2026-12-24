<script lang="ts">
  import { DataGrid, type GridColumnDef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { currency, ordersFor, people, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const usd = currency();
  const rows = people(100).map((p) => ({ ...p, orderCount: ordersFor(p.id).length }));
  type Row = Person & { orderCount: number };

  const columns: GridColumnDef<Row>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'lastName', header: 'Last name' },
    { accessorKey: 'orderCount', header: 'Orders', size: 100, meta: { dataType: 'number' } },
  ];

  // One panel at a time, only for people with orders, at a fixed height that scrolls inside.
  let last = $state('');

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<div style:display="grid" style:gap="8px">
  <DataGrid
    toolbarControls={allToolbarControls}
    sidebar={allSidebarTabs}
    {columns}
    data={rows}
    getRowId={(r) => r.id}
    height={400}
    detailExpandMode="single"
    detailHeight={140}
    hasDetail={(r) => r.orderCount > 0}
    onDetailExpandedChange={(r, open) => (last = `${open ? 'Opened' : 'Closed'} ${r.firstName} ${r.lastName}`)}
    colorMode={colorMode.current}
  >
    {#snippet renderDetail(row)}
      <ul style:margin="0" style:padding-inline-start="18px" style:font-size="13px">
        {#each ordersFor(row.original.id) as o (o.id)}
          <li>{o.date}: {o.quantity} × {o.product} ({usd.format(o.total)})</li>
        {/each}
      </ul>
    {/snippet}
  </DataGrid>
  <p style:margin="0" style:font-size="13px" aria-live="polite">
    {last || 'Rows without orders have no arrow.'}
  </p>
</div>
