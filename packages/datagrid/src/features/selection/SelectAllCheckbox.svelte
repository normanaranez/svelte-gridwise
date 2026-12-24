<!-- React's `SelectAllCheckbox` (in `SelectionColumn.tsx`): the checkbox column's header. -->
<script lang="ts">
  import { useGridUi } from '../../components/GridContext';
  import Checkbox from './Checkbox.svelte';

  const ui = useGridUi();
  const grid = ui.grid;
  // With tree data or grouping, "all" includes rows inside collapsed parents and groups.
  const loadedIds = $derived(grid.allRowIds);
  const selectedLoaded = $derived(loadedIds.filter((id) => grid.selection.isSelected(id)).length);
  const all = $derived(loadedIds.length > 0 && selectedLoaded === loadedIds.length);
</script>

{#if grid.options.selectionMode === 'multiple'}
  <Checkbox
    checked={all}
    indeterminate={selectedLoaded > 0 && !all}
    label={grid.locale.selectAllRows}
    onChange={() => {
      if (all) grid.selection.clear();
      else grid.selection.setRows(loadedIds, true);
    }}
  />
{/if}
