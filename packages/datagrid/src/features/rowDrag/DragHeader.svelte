<!-- Screen readers need a column name; the grip's own label says what the column is for (React's `DragHeader`). -->
<script lang="ts">
  import { useGridUi } from '../../components/GridContext';

  const ui = useGridUi();
</script>

<span class="dg-sr">{ui.grid.locale.rowDragHandle}</span>
