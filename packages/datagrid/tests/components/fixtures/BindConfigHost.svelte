<!-- An app that keeps the grid's layout in its own state with `bind:config` (Q1), in `$state.raw` as the docs advise
     (BindConfig.test.ts, ssr/bindConfig.test.ts, and svelte-check pins the binding's type). -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { DataGrid, type ConfigChangeMeta, type DataGridProps, type DataGridRef, type GridConfig, type GridConfigInput } from '../../../src';
  import { flatColumns, makePeople, type Person } from '../../fixtures';

  let {
    initial,
    writeBack = false,
    onConfigChange,
    grid = {},
  }: {
    initial?: GridConfigInput;
    /** The app also writes the config it receives back to the bound value, as a React-style handler would. */
    writeBack?: boolean;
    onConfigChange?: (config: GridConfig, change: ConfigChangeMeta) => void;
    grid?: Partial<DataGridProps<Person>>;
  } = $props();

  let config = $state.raw<GridConfigInput | undefined>(untrack(() => initial));
  let ref = $state<DataGridRef<Person>>();

  export function bound(): GridConfigInput | undefined {
    return config;
  }
  export function api(): DataGridRef<Person> {
    return ref!;
  }
  function oldestFirst() {
    config = { ...(config ?? ref!.getConfig()), sorting: [{ id: 'age', desc: true }] };
  }
  function handle(next: GridConfig, change: ConfigChangeMeta) {
    onConfigChange?.(next, change);
    if (writeBack) config = next;
  }
</script>

<button type="button" onclick={oldestFirst}>Oldest first</button>
<output data-testid="bound-sorting">{JSON.stringify(config?.sorting ?? null)}</output>
<DataGrid
  bind:this={ref}
  bind:config
  columns={flatColumns}
  data={makePeople(5)}
  getRowId={(r) => r.id}
  onConfigChange={handle}
  {...grid}
/>
