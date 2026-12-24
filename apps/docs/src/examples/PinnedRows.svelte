<script lang="ts">
  import { DataGrid } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people, type Person } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(300);
  const blank: Person = { ...data[0]!, id: '', firstName: '', lastName: '', email: '', title: '', city: '', country: '', department: '' };

  // "You" stays on top, the totals stay at the bottom, and both scroll sideways with the columns.
  const you: Person = { ...data[42]!, id: 'you', firstName: 'You', lastName: '(signed in)' };
  const totals: Person = {
    ...blank,
    id: 'totals',
    firstName: 'Total',
    lastName: `${data.length} people`,
    age: Math.round(data.reduce((sum, p) => sum + p.age, 0) / data.length),
    salary: data.reduce((sum, p) => sum + p.salary, 0),
  };

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<DataGrid
  columns={personColumns}
  {data}
  getRowId={(r) => r.id}
  height={460}
  pinnedTopRows={[you]}
  pinnedBottomRows={[totals]}
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  colorMode={colorMode.current}
/>
