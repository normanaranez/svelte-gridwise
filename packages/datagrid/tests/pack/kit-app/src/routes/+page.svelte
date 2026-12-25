<script lang="ts">
  import { DataGrid, DataGridThemeProvider, materialTheme } from '@gridwise/svelte';
  import '@gridwise/svelte/styles.css';

  type Person = { id: string; name: string; age: number };
  const people: Person[] = [
    { id: '1', name: 'Ada Lovelace', age: 36 },
    { id: '2', name: 'Grace Hopper', age: 85 },
  ];

  function rowId(p: Person) {
    return p.id;
  }
</script>

<!--
  TData is inferred from `data`: `p` is a Person, so a missing field is an error. If inference failed, `p` would be
  `any` and the @ts-expect-error would itself be reported as unused.
-->
<!-- The packed provider type-checks and prerenders its theme onto the grid (scripts/test-pack.mjs). -->
<DataGridThemeProvider theme={materialTheme} colorMode="dark">
  <DataGrid
    columns={[
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'age', header: 'Age' },
    ]}
    data={people}
    getRowId={(p) => {
      // @ts-expect-error `missing` is not a Person field
      void p.missing;
      return rowId(p);
    }}
  />
</DataGridThemeProvider>
