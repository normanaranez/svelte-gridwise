<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { createFetchPeople, people, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const slowFetch = createFetchPeople({ latency: 2500 });
  const data = people(50);

  type Mode = 'rows' | 'empty' | 'slow';
  const modes: Mode[] = ['rows', 'empty', 'slow'];

  // Custom empty and loading states. "Slow" shows skeleton rows while the first page loads.
  let mode = $state<Mode>('empty');
  const source: { data: Person[] } | { fetchPage: typeof slowFetch } = $derived(
    mode === 'slow' ? { fetchPage: slowFetch } : { data: mode === 'rows' ? data : [] },
  );

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<div>
  <div class="mb-2 flex gap-2 text-sm" role="radiogroup" aria-label="Data">
    {#each modes as m (m)}
      <label class="flex items-center gap-1">
        <input type="radio" name="empty-mode" value={m} bind:group={mode} /> {m}
      </label>
    {/each}
  </div>
  <!-- A new grid per mode, as React's `key={mode}`. -->
  {#key mode}
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      columns={personColumns}
      {...source}
      getRowId={(r) => r.id}
      height={360}
      colorMode={colorMode.current}
    >
      {#snippet emptyState()}
        <p>No people here yet. Invite your team to get started.</p>
      {/snippet}
    </DataGrid>
  {/key}
</div>
