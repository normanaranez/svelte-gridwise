<!--
  The Bento cards' live grids (React's MiniDemos.tsx exports five components; `demo` picks which one this renders, as
  Vue's port does): VirtualDemo, FilterDemo, ThemeDemo, GroupingDemo, RangeDemo.
-->
<script lang="ts" module>
  import { DataGrid, themes, type GridColumnDef, type ThemeName, type ThemeOverrides } from '@gridwise/svelte';
  import { gridwiseTheme } from '#lib/gridTheme.ts';
  import { currency, people, type Person } from '../../examples/mockApi';
  import { allSidebarTabs, allToolbarControls } from '../../examples/toolbar';

  /* ---------------- 100,000 rows, virtualized ---------------- */

  interface Order {
    id: number;
    customer: string;
    city: string;
    amount: number;
  }
  const CUSTOMERS = ['Arc Labs', 'Bolt & Co', 'Cedar Inc', 'Delta Works', 'Ember AG', 'Fjord Ltd', 'Grove Studio', 'Helix Corp'];
  const CITIES = ['Lisbon', 'Osaka', 'Austin', 'Nairobi', 'Lyon', 'Seoul', 'Lima', 'Oslo'];
  const ROWS = 100_000;
  function makeOrders(): Order[] {
    let seed = 7;
    const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    return Array.from({ length: ROWS }, (_, i) => ({
      id: i + 1,
      customer: CUSTOMERS[Math.floor(r() * CUSTOMERS.length)]!,
      city: CITIES[Math.floor(r() * CITIES.length)]!,
      amount: Math.round(r() * 1_000_000) / 100,
    }));
  }
  const usd = currency();
  const orderColumns: GridColumnDef<Order>[] = [
    { accessorKey: 'id', header: 'Order', size: 110, meta: { dataType: 'number' } },
    { accessorKey: 'customer', header: 'Customer', size: 240 },
    { accessorKey: 'city', header: 'City', size: 200 },
    { accessorKey: 'amount', header: 'Amount', size: 200, meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
  ];
  const whole = new Intl.NumberFormat('en-US');

  /* ---------------- Sorting & filtering ---------------- */

  const team = people(300);
  const filterColumns: GridColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'Name', size: 110 },
    { accessorKey: 'department', header: 'Department', size: 130, meta: { filterType: 'set' } },
    { accessorKey: 'age', header: 'Age', size: 80, meta: { dataType: 'number', filterType: 'number' } },
  ];
  const sortedInit = { sorting: [{ id: 'age', desc: true }], density: 'compact' as const };

  /* ---------------- Theming ---------------- */

  type DocsThemeName = ThemeName | 'gridwise';
  const THEME_CHOICES: DocsThemeName[] = ['gridwise', ...(Object.keys(themes) as ThemeName[])];
  const themeLabel = (t: DocsThemeName) =>
    t === 'gridwise' ? 'GridWise' : t === 'antd' ? 'Ant Design' : t === 'shadcn' ? 'shadcn/ui' : t[0]!.toUpperCase() + t.slice(1);
  const gridThemeFor = (t: DocsThemeName): ThemeOverrides => (t === 'gridwise' ? gridwiseTheme : themes[t]);
  const themeColumns: GridColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'Name', size: 150 },
    { accessorKey: 'title', header: 'Title', size: 190 },
    { accessorKey: 'city', header: 'City', size: 170 },
  ];

  /* ---------------- Grouping & aggregation ---------------- */

  const groupColumns: GridColumnDef<Person>[] = [
    { accessorKey: 'department', header: 'Department', size: 210 },
    { accessorKey: 'salary', header: 'Salary (sum)', size: 140, meta: { dataType: 'number', aggregation: 'sum', valueFormatter: (v) => usd.format(Number(v)) } },
  ];
  const groupedInit = { grouping: ['department'], density: 'compact' as const };

  /* ---------------- Cell ranges & export ---------------- */

  const rangeColumns: GridColumnDef<Person>[] = [
    { accessorKey: 'firstName', header: 'Name', size: 110 },
    { accessorKey: 'city', header: 'City', size: 100 },
    { accessorKey: 'salary', header: 'Salary', size: 120, meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
  ];
  const compact = { density: 'compact' as const };

  export type MiniDemoName = 'virtual' | 'filter' | 'theme' | 'grouping' | 'range';
</script>

<script lang="ts">
  import ExampleFrame from '#lib/ExampleFrame.svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';

  let { demo }: { demo: MiniDemoName } = $props();

  /* VirtualDemo: count the row elements actually in the DOM; that's what virtualization keeps small. */
  // svelte-ignore state_referenced_locally -- `demo` picks the component once, as React's five exports do.
  const orders = demo === 'virtual' ? makeOrders() : [];
  let inDom = $state(0);
  function countRows(el: HTMLElement) {
    let raf = 0;
    const count = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => (inDom = el.querySelectorAll('[role="row"][aria-rowindex]').length));
    };
    count();
    el.addEventListener('scroll', count, true);
    const mo = new MutationObserver(count);
    mo.observe(el, { childList: true, subtree: true });
    return () => {
      el.removeEventListener('scroll', count, true);
      mo.disconnect();
      cancelAnimationFrame(raf);
    };
  }

  // The site's light/dark mode, passed to every grid (React's frame sets it with its theme provider, which is still coming here).
  const colorMode = exampleColorMode();
  /* ThemeDemo */
  let theme = $state<DocsThemeName>('gridwise');
</script>

{#if demo === 'virtual'}
  <div {@attach countRows}>
    <ExampleFrame>
      <DataGrid columns={orderColumns} data={orders} getRowId={(r) => String(r.id)} height={390} showToolbar={false} colorMode={colorMode.current} aria-label="100,000 orders" />
    </ExampleFrame>
    <p class="mt-3 flex flex-wrap items-baseline gap-x-2 text-sm text-fg-muted" aria-live="off">
      <span class="font-display text-lg font-extrabold text-heading tabular-nums">{whole.format(inDom)}</span>
      rows in the DOM out of
      <span class="font-semibold text-heading tabular-nums">{whole.format(ROWS)}</span>. Scroll the grid and watch it stay small.
    </p>
  </div>
{:else if demo === 'filter'}
  <ExampleFrame>
    <DataGrid
      columns={filterColumns}
      data={team}
      getRowId={(r) => r.id}
      height={240}
      floatingFilters
      showToolbar={false}
      initialConfig={sortedInit}
      colorMode={colorMode.current}
      aria-label="Sortable, filterable team"
    />
  </ExampleFrame>
{:else if demo === 'theme'}
  <div>
    <div class="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Grid theme">
      {#each THEME_CHOICES as t (t)}
        <button type="button" class="ov-chip" aria-pressed={theme === t} onclick={() => (theme = t)}>{themeLabel(t)}</button>
      {/each}
    </div>
    <DataGrid
      columns={themeColumns}
      data={team}
      getRowId={(r) => r.id}
      theme={gridThemeFor(theme)}
      colorMode={colorMode.current}
      height={200}
      showToolbar={false}
      selectionMode="multiple"
      checkboxSelection
      aria-label="Grid with the {themeLabel(theme)} theme"
    />
  </div>
{:else if demo === 'grouping'}
  <ExampleFrame>
    <DataGrid
      columns={groupColumns}
      data={team}
      getRowId={(r) => r.id}
      height={240}
      showToolbar={false}
      initialConfig={groupedInit}
      colorMode={colorMode.current}
      aria-label="Team grouped by department"
    />
  </ExampleFrame>
{:else}
  <ExampleFrame>
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      columns={rangeColumns}
      data={team}
      getRowId={(r) => r.id}
      height={240}
      cellSelection
      initialConfig={compact}
      colorMode={colorMode.current}
      aria-label="Select cells and copy them"
    />
  </ExampleFrame>
{/if}
