<script lang="ts">
  import { DataGrid, type DataGridProps, type GridColumnDef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { people, type Person } from './mockApi';

  const data = people(300);
  const select = 'rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900';
  type Size = NonNullable<DataGridProps<Person>['groupPanelSize']>;

  const columns: GridColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name', size: 140 },
    { accessorKey: 'lastName', header: 'Last name', size: 140 },
    { accessorKey: 'department', header: 'Department' },
    { accessorKey: 'country', header: 'Country' },
    { accessorKey: 'title', header: 'Title' },
  ];

  // `groupPanelSize` scales the chips, the hint and the buttons; `groupPanelHeight` is the bar's minimum height.
  let size = $state<Size>('large');
  let height = $state(56);

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<div>
  <div class="mb-2 flex flex-wrap gap-2">
    <select aria-label="Group panel size" class={select} bind:value={size}>
      <option value="small">small</option>
      <option value="medium">medium</option>
      <option value="large">large</option>
    </select>
    <select aria-label="Group panel height" class={select} bind:value={height}>
      <option value={40}>40px</option>
      <option value={56}>56px</option>
      <option value={72}>72px</option>
    </select>
  </div>
  <DataGrid
    {columns}
    {data}
    getRowId={(r) => r.id}
    height={360}
    showGroupPanel
    groupPanelSize={size}
    groupPanelHeight={height}
    initialConfig={{ grouping: ['department', 'country'] }}
    colorMode={colorMode.current}
  />
</div>
