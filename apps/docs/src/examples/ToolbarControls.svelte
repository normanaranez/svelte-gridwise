<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people } from './mockApi';

  const data = people(200);

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  Only search shows by default. Turn on the controls you want; leave out the rest.
  (The keyboard shortcuts button, `shortcuts`, is coming soon to the Svelte grid.)
-->
<DataGrid
  columns={personColumns}
  {data}
  getRowId={(r) => r.id}
  height={360}
  toolbarControls={{
    search: true,
    undoRedo: true,
    density: true,
    export: true,
  }}
  sidebar={{ columns: true, filters: true, views: true }}
  colorMode={colorMode.current}
/>
