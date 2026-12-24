<script lang="ts">
  import { untrack } from 'svelte';
  import { DataGrid, type DataGridRef, type Density, type GridColumnDef, type GridConfig, type SidebarTab } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { currency, people, type Person } from './mockApi';

  const usd = currency();
  const data = people(500);

  const columns: GridColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'lastName', header: 'Last name' },
    { accessorKey: 'department', header: 'Department', size: 150, meta: { filterType: 'set' } },
    { accessorKey: 'title', header: 'Title', size: 180 },
    { accessorKey: 'salary', header: 'Salary', size: 130, meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
    { accessorKey: 'country', header: 'Country', meta: { filterType: 'set' } },
    { accessorKey: 'status', header: 'Status', size: 120, meta: { filterType: 'set' } },
    { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
  ];

  const panels: { tab: SidebarTab; label: string }[] = [
    { tab: 'columns', label: 'Columns' },
    { tab: 'filters', label: 'Filters' },
    { tab: 'views', label: 'Views' },
  ];
  const densities: Density[] = ['compact', 'standard', 'comfortable'];

  const field = 'h-8 rounded-md border border-line bg-transparent px-2.5 text-sm text-heading';
  const button =
    'h-8 rounded-md px-3 text-sm font-medium text-fg-muted transition-colors hover:bg-gw-blue-600/10 hover:text-heading disabled:pointer-events-none disabled:opacity-40';
  const group = 'flex items-center gap-0.5 rounded-md border border-line p-0.5';
  const divider = 'hidden h-6 w-px bg-line sm:block';

  // The grid's own toolbar and sidebar buttons are hidden: everything above the grid is the app's own design,
  // and each control calls the grid through bind:this (setSearch, openSidebar, undo, setConfig, exportData).
  // The keyboard shortcuts dialog (`openShortcuts`) is coming soon to the Svelte grid, so there is no Shortcuts button.
  let grid: DataGridRef<Person> | undefined = $state();
  let controls = $state({ canUndo: false, canRedo: false, sidebarOpen: false, density: 'standard' as Density });
  // The panel last opened from here, so its button shows as pressed while the sidebar is open.
  let panel = $state<SidebarTab>('columns');
  let selected = $state(0);

  // Copies what the controls show from the grid whenever its layout changes. onConfigChange hands over the new
  // config, so it is read from there rather than from the grid.
  function sync(next?: GridConfig) {
    if (!grid) return;
    const config = next ?? grid.getConfig();
    controls = { canUndo: grid.canUndo(), canRedo: grid.canRedo(), sidebarOpen: config.sidebarOpen, density: config.density };
  }
  // Once the grid is there (React's mount effect).
  $effect(() => {
    if (grid) untrack(() => sync());
  });

  function togglePanel(tab: SidebarTab) {
    if (controls.sidebarOpen && panel === tab) grid?.closeSidebar();
    else grid?.openSidebar(tab);
    panel = tab;
  }

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<div>
  <div role="toolbar" aria-label="Employee controls" class="mb-3 flex flex-wrap items-center gap-2 rounded-[var(--radius-control)] border border-line bg-surface p-2">
    <input
      type="search"
      aria-label="Search employees"
      placeholder="Search employees…"
      class="{field} w-full sm:w-56"
      oninput={(e) => grid?.setSearch(e.currentTarget.value)}
    />
    <span class={divider}></span>
    <div class={group}>
      {#each panels as p (p.tab)}
        {const open = $derived(controls.sidebarOpen && panel === p.tab)}
        <button
          type="button"
          aria-pressed={open}
          class={open ? `${button} bg-gw-blue-600 text-white hover:bg-gw-blue-600 hover:text-white` : button}
          onclick={() => togglePanel(p.tab)}>{p.label}</button
        >
      {/each}
    </div>
    <div class={group}>
      <button type="button" class={button} disabled={!controls.canUndo} onclick={() => grid?.undo()}>Undo</button>
      <button type="button" class={button} disabled={!controls.canRedo} onclick={() => grid?.redo()}>Redo</button>
    </div>
    <select
      aria-label="Row density"
      class={field}
      value={controls.density}
      onchange={(e) => grid?.setConfig({ density: e.currentTarget.value as Density })}
    >
      {#each densities as d (d)}
        <option value={d}>{d[0]!.toUpperCase() + d.slice(1)}</option>
      {/each}
    </select>
    <div class="ml-auto flex items-center gap-2">
      <span aria-live="polite" class="text-xs text-fg-muted">{selected ? `${selected} selected` : ''}</span>
      <button type="button" class={button} onclick={() => void grid?.exportData({ format: 'csv', fileName: 'employees' })}>Export CSV</button>
    </div>
  </div>
  <DataGrid
    bind:this={grid}
    aria-label="Employees"
    {columns}
    {data}
    getRowId={(r) => r.id}
    height={520}
    showToolbar={false}
    sidebar={{ buttons: false, tabs: ['columns', 'filters', 'views'] }}
    selectionMode="multiple"
    checkboxSelection
    floatingFilters
    onConfigChange={(config) => sync(config)}
    onSelectionChange={(_, rows) => (selected = rows.length)}
    colorMode={colorMode.current}
  />
</div>
