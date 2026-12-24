<script lang="ts">
  import { DataGrid, themes, type ColorMode, type Density, type ThemeName } from '@gridwise/svelte';
  import { personColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(300);
  const select = 'rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900';

  // Six presets, light and dark modes, and three densities. Every preset is a
  // set of tokens (CSS variables), so you can start from one and override a few.
  let name = $state<ThemeName>('material');
  let mode = $state<ColorMode>('light');
  let density = $state<Density>('standard');
</script>

<div>
  <div class="mb-2 flex flex-wrap gap-2">
    <select aria-label="Theme" class={select} bind:value={name}>
      {#each Object.keys(themes) as t (t)}
        <option>{t}</option>
      {/each}
    </select>
    <select aria-label="Mode" class={select} bind:value={mode}>
      <option>light</option>
      <option>dark</option>
    </select>
    <select aria-label="Density" class={select} bind:value={density}>
      <option>compact</option>
      <option>standard</option>
      <option>comfortable</option>
    </select>
  </div>
  <!-- initialConfig is read once, so a new density starts a new grid. -->
  {#key density}
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      columns={personColumns}
      {data}
      getRowId={(r) => r.id}
      height={400}
      theme={themes[name]}
      colorMode={mode}
      initialConfig={{ density }}
      checkboxSelection
      selectionMode="multiple"
    />
  {/key}
</div>
