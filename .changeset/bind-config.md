---
'@gridwise/svelte': minor
---

New: `bind:config`. Bind the grid's layout to your own state and it stays in step both ways:

```svelte
<script lang="ts">
  import { DataGrid, type GridConfigInput } from '@gridwise/svelte';
  let config = $state.raw<GridConfigInput>();
</script>

<DataGrid {columns} {data} getRowId={(r) => r.id} bind:config />
```

The grid writes every layout change (sorting, filters, column order, sizes, visibility and pinning, density, views, undo and redo, a stored config loading) to your variable, exactly when `onConfigChange` fires and with the same config. Whatever you write to it is what the grid shows, so your own buttons can change the layout by assigning it. `onConfigChange` still fires alongside the binding, and writing back the config it gives you is safe. A binding that starts unset leaves the grid on `initialConfig` or its stored layout until the first change. Your own writes to the bound value are shown but, as with React's controlled `config`, not saved to `storage` and not undoable; use the grid's `setConfig(...)` for that. Without `bind:` in markup, and with `mount()` given a plain props object, `config` with `onConfigChange` works exactly as before, as in the React grid; a `$state` props object passed to `mount()` binds every bindable prop, `config` included, as Svelte does for any component. See the [Config Persistence docs](https://normanaranez.github.io/svelte-gridwise/features/persistence).

The README's "Coming soon" list is now empty.
