<script lang="ts">
  import { replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import { DataGrid, type GridConfig } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(500);

  function parse<T>(raw: string | null, fallback: T): T {
    try {
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }

  // Recipe: keep sorting and filters in the URL so a link reproduces the view.
  // The grid validates whatever it is given, so a hand-edited URL can't break it.
  // A prerendered page has no query string on the server, so the URL is read once, after mount, and the grid
  // starts again with it (`{#key}`): the server's HTML and the hydrated page stay the same.
  let initialConfig = $state<Partial<GridConfig> | null>(null);
  $effect(() => {
    const params = new URL(location.href).searchParams;
    initialConfig = {
      sorting: parse<GridConfig['sorting']>(params.get('sort'), []),
      columnFilters: parse<GridConfig['columnFilters']>(params.get('filters'), []),
    };
  });

  // SvelteKit's shallow routing: change the query string without a navigation (or a scroll to the top).
  function onConfigChange(config: GridConfig) {
    const url = new URL(location.href);
    url.searchParams.set('sort', JSON.stringify(config.sorting));
    url.searchParams.set('filters', JSON.stringify(config.columnFilters));
    replaceState(url, page.state);
  }

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

{#key initialConfig}
  <DataGrid
    toolbarControls={allToolbarControls}
    sidebar={allSidebarTabs}
    columns={personColumns}
    {data}
    getRowId={(r) => r.id}
    height={400}
    initialConfig={initialConfig ?? {}}
    onConfigChange={initialConfig ? onConfigChange : undefined}
    colorMode={colorMode.current}
  />
{/key}
