<script lang="ts" module>
  import type { StorageAdapter } from '@gridwise/svelte';

  // A storage adapter can be async: save layouts to your backend per user.
  // This one fakes a REST API with a 300 ms delay.
  const fakeServer = new Map<string, string>();
  const apiStorage: StorageAdapter = {
    async get(key) {
      await new Promise((r) => setTimeout(r, 300));
      return fakeServer.get(key) ?? null;
    },
    async set(key, value) {
      await new Promise((r) => setTimeout(r, 300));
      fakeServer.set(key, value);
    },
    async remove(key) {
      fakeServer.delete(key);
    },
  };
</script>

<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(300);

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  columns={personColumns}
  {data}
  getRowId={(r) => r.id}
  height={420}
  storage={apiStorage}
  storageKey="user-42:people"
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  colorMode={colorMode.current}
/>
