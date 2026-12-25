<script lang="ts">
  import { untrack } from 'svelte';
  import { DataGrid, type DataGridRef, type GridView, type SidebarTab } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people, type Person } from './mockApi';

  const data = people(300);
  const btn = 'rounded-md border border-zinc-300 px-2.5 py-1 text-sm hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800';
  const panels: { tab: SidebarTab; label: string }[] = [
    { tab: 'columns', label: 'Columns' },
    { tab: 'filters', label: 'Filters' },
    { tab: 'views', label: 'Views' },
  ];

  // The grid shows no toolbar and no sidebar buttons: every control here is the app's own, calling the grid (bind:this).
  let grid: DataGridRef<Person> | undefined = $state();
  // What the controls show, copied from the grid whenever the layout or the views change.
  let controls = $state({ canUndo: false, canRedo: false, views: [] as GridView[], activeViewId: '' });
  function sync() {
    if (!grid) return;
    controls = { canUndo: grid.canUndo(), canRedo: grid.canRedo(), views: grid.views.state.views, activeViewId: grid.views.activeView?.id ?? '' };
  }
  // Once the grid is there (React's mount effect).
  $effect(() => {
    if (grid) untrack(sync);
  });

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<div>
  <div class="mb-2 flex flex-wrap items-center gap-2">
    <input
      type="search"
      aria-label="Search people"
      placeholder="Search people…"
      class="w-48 rounded-md border border-zinc-300 bg-transparent px-2.5 py-1 text-sm dark:border-zinc-700"
      oninput={(e) => grid?.setSearch(e.currentTarget.value)}
    />
    {#each panels as p (p.tab)}
      <button type="button" class={btn} onclick={() => grid?.openSidebar(p.tab)}>{p.label}</button>
    {/each}
    <button type="button" class={btn} disabled={!controls.canUndo} onclick={() => grid?.undo()}>Undo</button>
    <button type="button" class={btn} disabled={!controls.canRedo} onclick={() => grid?.redo()}>Redo</button>
    <select
      aria-label="Saved view"
      class="rounded-md border border-zinc-300 bg-transparent px-2 py-1 text-sm dark:border-zinc-700"
      value={controls.activeViewId}
      onchange={(e) => {
        if (e.currentTarget.value) grid?.views.apply(e.currentTarget.value);
        sync();
      }}
    >
      <option value="">No view</option>
      {#each controls.views as v (v.id)}
        <option value={v.id}>{v.name}</option>
      {/each}
    </select>
    <button
      type="button"
      class={btn}
      onclick={() => {
        grid?.views.saveAsNew(`View ${controls.views.length + 1}`);
        sync();
      }}>Save view</button
    >
    <button type="button" class={btn} onclick={() => void grid?.exportData({ format: 'csv' })}>Export CSV</button>
    <button type="button" class={btn} onclick={() => grid?.openShortcuts()}>Shortcuts</button>
  </div>
  <DataGrid
    bind:this={grid}
    columns={personColumns}
    {data}
    getRowId={(r) => r.id}
    height={400}
    showToolbar={false}
    sidebar={{ buttons: false, tabs: ['columns', 'filters', 'views'] }}
    onConfigChange={sync}
    colorMode={colorMode.current}
  />
</div>
