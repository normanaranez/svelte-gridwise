<script lang="ts">
  import { DataGrid, type GridColumnDef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { createFetchPeople, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  // Half of the requests fail. Failed pages show a retry button; a broken cell
  // renderer only breaks its own cell.
  const flakyFetch = createFetchPeople({ failureRate: 0.5 });

  const columns: GridColumnDef<Person>[] = [
    ...personColumns,
    {
      id: 'fragile',
      header: 'Fragile cell',
      cell: ({ row }) => {
        if (row.original.rating < 2) throw new Error('Cannot render low ratings');
        return `★ ${row.original.rating}`;
      },
    },
  ];

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  {columns}
  fetchPage={flakyFetch}
  getRowId={(r) => r.id}
  height={420}
  onRenderError={(error, info) => console.warn('cell failed', info, error)}
  colorMode={colorMode.current}
>
  {#snippet errorState(error, retry)}
    <div role="alert" class="text-center">
      <p class="mb-2">{error instanceof Error ? error.message : 'Something went wrong.'}</p>
      <button type="button" class="rounded-md border px-3 py-1" onclick={retry}>Try again</button>
    </div>
  {/snippet}
</DataGrid>
