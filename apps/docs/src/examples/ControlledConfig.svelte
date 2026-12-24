<script lang="ts">
  import { DataGrid, type GridConfig } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(300);

  // Fully controlled: the config lives in your state, and every change comes
  // through `onConfigChange` with a description of what changed.
  let config = $state.raw<GridConfig | undefined>();
  let last = $state('');

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<div class="grid gap-3 lg:grid-cols-[1fr_280px]">
  <DataGrid
    toolbarControls={allToolbarControls}
    sidebar={allSidebarTabs}
    columns={personColumns}
    {data}
    getRowId={(r) => r.id}
    height={420}
    {config}
    onConfigChange={(next, change) => {
      config = next;
      last = change.type;
    }}
    colorMode={colorMode.current}
  />
  <div class="text-xs">
    <p class="mb-1 font-semibold">Last change: {last || '—'}</p>
    <pre class="h-[390px] overflow-auto rounded bg-zinc-100 p-2 dark:bg-zinc-900">{JSON.stringify(config, null, 2)}</pre>
  </div>
</div>
