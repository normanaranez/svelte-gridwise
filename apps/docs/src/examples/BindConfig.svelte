<script lang="ts">
  import { DataGrid, type DataGridRef, type GridConfigInput } from '@gridwise/svelte';
  import { personColumns } from './columns';
  import { people, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(300);
  const button = 'rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700';

  // Two-way binding: the grid writes every layout change here, and whatever you
  // write here is what the grid shows. `$state.raw` keeps the config a plain
  // object (the grid replaces it on every change, it never mutates it).
  // It stays unset until the first change; until then the grid keeps its own.
  let config = $state.raw<GridConfigInput>();
  let grid: DataGridRef<Person> | undefined = $state();

  // Your own controls just write the bound value.
  const layout = () => config ?? grid!.getConfig();
  const highestPaid = () => (config = { ...layout(), sorting: [{ id: 'salary', desc: true }] });
  const compact = () => (config = { ...layout(), density: 'compact' });
</script>

<div class="grid gap-3">
  <div class="flex flex-wrap items-center gap-2">
    <button type="button" class={button} onclick={highestPaid}>Highest paid first</button>
    <button type="button" class={button} onclick={compact}>Compact rows</button>
    <span class="text-xs text-zinc-600 dark:text-zinc-400">
      Bound sorting: {config ? config.sorting.map((s) => `${s.id} ${s.desc ? '↓' : '↑'}`).join(', ') || 'none' : 'not set yet'}
    </span>
  </div>
  <DataGrid
    toolbarControls={allToolbarControls}
    sidebar={allSidebarTabs}
    columns={personColumns}
    {data}
    getRowId={(r) => r.id}
    height={400}
    bind:this={grid}
    bind:config
  />
</div>
