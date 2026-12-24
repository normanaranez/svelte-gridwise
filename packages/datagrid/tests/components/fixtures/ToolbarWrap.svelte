<!-- Test host: a `toolbar` snippet that wraps the default toolbar it receives. -->
<script lang="ts">
  import { DataGrid } from '../../../src';
  import { flatColumns, makePeople, type Person } from '../../fixtures';

  let { showToolbar = true }: { showToolbar?: boolean } = $props();
</script>

<DataGrid columns={flatColumns} data={makePeople(3)} getRowId={(r: Person) => r.id} {showToolbar}>
  {#snippet toolbar(defaultToolbar)}
    <div data-testid="app-toolbar">
      <button type="button">App action</button>
      {@render defaultToolbar()}
    </div>
  {/snippet}
</DataGrid>
