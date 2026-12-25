<!-- A grid whose locale changes from inside the app, as a language picker does (I18n.test.ts). A button, not rerender:
     Testing Library's rerender can re-run effects and hide a non-reactive prop (CLAUDE.md). -->
<script lang="ts">
  import { DataGrid, type GridColumnDef, type GridLocale } from '../../../src';
  import { makePeople, type Person } from '../../fixtures';

  const de: Partial<GridLocale> = {
    code: 'de-DE',
    grid: 'Datenraster',
    searchPlaceholder: 'Alle Spalten durchsuchen…',
    columnMenu: (c) => `Spaltenmenü ${c}`,
    groupChipRoleDescription: 'Gruppen-Chip',
    groupChipInstructions: 'Leertaste zum Aufnehmen.',
  };
  let locale = $state<Partial<GridLocale> | undefined>(undefined);
  const columns: GridColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'First name' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
  ];
  const data = makePeople(2).map((p, i) => ({ ...p, age: i === 0 ? 1234.5 : p.age }));
</script>

<button onclick={() => (locale = de)}>Deutsch</button>
<DataGrid
  {columns}
  {data}
  getRowId={(r) => r.id}
  {locale}
  showGroupPanel
  groupDefaultExpanded={-1}
  initialConfig={{ grouping: ['city'] }}
/>
