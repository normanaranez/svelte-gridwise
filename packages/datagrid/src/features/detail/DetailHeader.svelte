<!-- The expand column's header: a name for screen readers only (React's `DetailHeader`). -->
<script lang="ts">
  import { useGridUi } from '../../components/GridContext';

  const ui = useGridUi();
</script>

<span class="dg-sr">{ui.grid.locale.detailColumn}</span>
