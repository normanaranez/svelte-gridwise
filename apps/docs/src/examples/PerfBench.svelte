<script lang="ts">
  import { DataGrid, type DataGridRef } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { allPeople, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = allPeople();

  interface Result {
    mountMs: number;
    fps: number;
    worstFrameMs: number;
  }

  // Mounts a 100k-row grid, then scrolls it programmatically for two seconds and
  // measures frames. Numbers depend on your machine; compare runs, not absolutes.
  let grid: DataGridRef<Person> | undefined = $state();
  let mounted = $state(false);
  let result = $state<Result | null>(null);
  let running = $state(false);
  let mountMs = 0;

  function mount() {
    result = null;
    const start = performance.now();
    mounted = true;
    requestAnimationFrame(() => requestAnimationFrame(() => (mountMs = performance.now() - start)));
  }

  function scroll() {
    running = true;
    const frames: number[] = [];
    const start = performance.now();
    let last = start;
    let row = 0;
    const tick = (now: number) => {
      frames.push(now - last);
      last = now;
      row += 400;
      grid?.scrollToRow(row % data.length);
      if (now - start < 2000) requestAnimationFrame(tick);
      else {
        running = false;
        result = {
          mountMs: Math.round(mountMs),
          fps: Math.round((frames.length / (now - start)) * 1000),
          worstFrameMs: Math.round(Math.max(...frames.slice(1))),
        };
      }
    };
    requestAnimationFrame(tick);
  }

  const button = 'rounded-md border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-50 dark:border-zinc-700';

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<div>
  <div class="mb-2 flex items-center gap-2">
    <button type="button" class={button} onclick={mount} disabled={mounted}>1. Mount 100k rows</button>
    <button type="button" class={button} onclick={scroll} disabled={!mounted || running}>2. Scroll for 2 s</button>
    {#if result}
      <output class="text-sm">Mount {result.mountMs} ms · {result.fps} fps · worst frame {result.worstFrameMs} ms</output>
    {/if}
  </div>
  {#if mounted}
    <DataGrid
      bind:this={grid}
      columns={personColumns}
      {data}
      getRowId={(r) => r.id}
      height={420}
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      colorMode={colorMode.current}
    />
  {/if}
</div>
