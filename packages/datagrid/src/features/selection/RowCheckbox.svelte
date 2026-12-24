<!-- React's `RowCheckbox` (in `SelectionColumn.tsx`): one row's checkbox. Per-row work is O(1) (`checkState`). -->
<script lang="ts">
  import type { Row, RowData } from '@tanstack/svelte-table';
  import type { GridFeatures } from '../../core/features';
  import { useGridUi } from '../../components/GridContext';
  import Checkbox from './Checkbox.svelte';

  let { row }: { row: Row<GridFeatures, RowData> } = $props();

  const ui = useGridUi();
  const grid = ui.grid;
  const filler = $derived(grid.tree?.model.fillers.has(row.original) ?? false);
  // `ui.props`, not `grid.options`: that getter rebuilds the whole options object and tracks every prop, per row.
  const isRowSelectable = $derived(ui.props.isRowSelectable);
  const selectable = $derived(isRowSelectable && !filler ? isRowSelectable(row.original) : true);
  const state = $derived(grid.selection.checkState(row.id));
</script>

<Checkbox
  checked={state === 'checked'}
  indeterminate={state === 'mixed'}
  disabled={!selectable}
  label={grid.locale.selectRow}
  onChange={(e) => grid.selection.toggle(row.id, grid.rows.findIndex((r) => r.id === row.id), e.shiftKey)}
/>
