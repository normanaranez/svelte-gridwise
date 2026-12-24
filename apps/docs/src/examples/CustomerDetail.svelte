<!-- MasterDetail.svelte's panel. Loads its own data when it mounts: panels only render while their row is on screen. -->
<script lang="ts">
  import { DataGrid, type GridColumnDef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { currency, fetchOrders, type Order, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  let { person }: { person: Person } = $props();

  const usd = currency();
  const orderColumns: GridColumnDef<Order>[] = [
    { accessorKey: 'date', header: 'Date', meta: { dataType: 'date' } },
    { accessorKey: 'product', header: 'Product', size: 180 },
    { accessorKey: 'quantity', header: 'Qty', size: 80, meta: { dataType: 'number' } },
    { accessorKey: 'total', header: 'Total', meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
  ];

  let orders = $state.raw<Order[] | null>(null);
  $effect(() => {
    const id = person.id;
    let live = true;
    void fetchOrders(id).then((o) => {
      if (live) orders = o;
    });
    return () => {
      live = false;
    };
  });

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<div style:display="grid" style:grid-template-columns="220px 1fr" style:gap="16px">
  <dl style:margin="0" style:font-size="13px" style:display="grid" style:gap="4px">
    <dt style:font-weight="600">Email</dt>
    <dd style:margin="0">{person.email}</dd>
    <dt style:font-weight="600">Title</dt>
    <dd style:margin="0">{person.title}</dd>
    <dt style:font-weight="600">Joined</dt>
    <dd style:margin="0">{person.joined}</dd>
  </dl>
  {#if orders === null}
    <p style:margin="0" style:font-size="13px">Loading orders…</p>
  {:else if orders.length === 0}
    <p style:margin="0" style:font-size="13px">No orders yet.</p>
  {:else}
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      aria-label={`Orders of ${person.firstName} ${person.lastName}`}
      columns={orderColumns}
      data={orders}
      getRowId={(o) => o.id}
      height={Math.min(220, 40 + orders.length * 36)}
      colorMode={colorMode.current}
    />
  {/if}
</div>
