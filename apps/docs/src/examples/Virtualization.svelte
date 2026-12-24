<script lang="ts">
  import { DataGrid, type GridColumnDef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { allPeople, METRIC_COUNT, type Person } from './mockApi';
  import { personColumns } from './columns';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  // 100,000 rows × 49 columns. Only the visible rows *and* columns are rendered.
  const metricColumns: GridColumnDef<Person>[] = Array.from({ length: METRIC_COUNT }, (_, i) => ({
    id: `m${i + 1}`,
    accessorFn: (row: Person) => row[`m${i + 1}`],
    header: `Metric ${i + 1}`,
    size: 110,
    meta: { dataType: 'number' as const },
  }));

  const columns = [...personColumns, ...metricColumns];
  const data = allPeople();

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  {columns}
  {data}
  getRowId={(r) => r.id}
  height={520}
  initialConfig={{ columnPinning: { left: ['firstName'], right: [] } }}
  colorMode={colorMode.current}
/>
