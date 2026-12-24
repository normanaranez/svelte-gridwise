<!-- Test host: a `toolbar` snippet that wraps the default toolbar it receives. -->
<script lang="ts">
  import { DataGrid } from '../../../src';
  import { flatColumns, makePeople, type Person } from '../../fixtures';
</script>

<DataGrid columns={flatColumns} data={makePeople(3)} getRowId={(r: Person) => r.id}>
  {#snippet toolbar(defaultToolbar)}
    <div data-testid="app-toolbar">
      <button type="button">App action</button>
      {@render defaultToolbar()}
    </div>
  {/snippet}
</DataGrid>
