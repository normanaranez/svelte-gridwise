<!-- React's Bento: one card per strength, most with a live grid. -->
<script lang="ts" module>
  const TS_SNIPPET = `const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'Name' },
  { accessorKey: 'salary', header: 'Salary',
    meta: { dataType: 'number', aggregation: 'sum' } },
];

let grid: DataGridRef<Person> | undefined = $state();
const picked = grid?.getSelectedRows(); // Person[]`;

  // @gridwise/svelte's own budgets, measured with `pnpm --filter @gridwise/svelte size` (2026-12-24); update when they change.
  const SIZES = [
    { label: 'Every feature', kb: 151.8 },
    { label: 'Headless core', kb: 53.5 },
    { label: 'Stylesheet', kb: 3.9 },
  ];
  const TOTAL = 152;

  const KEYS = ['↑', '↓', '←', '→', 'Enter', 'Space', 'Ctrl C'];
</script>

<script lang="ts">
  import CodeBlock from '#lib/CodeBlock.svelte';
  import BentoCard from './BentoCard.svelte';
  import LazyMount from './LazyMount.svelte';
  import MiniDemos from './MiniDemos.svelte';
  import Reveal from './Reveal.svelte';

  // KeyCaps: steps the highlighted key unless the reader prefers reduced motion.
  let active = $state(0);
  $effect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => (active = (active + 1) % KEYS.length), 900);
    return () => window.clearInterval(id);
  });
</script>

<section class="ov-section" aria-labelledby="why">
  <div class="ov-container">
    <Reveal class="mx-auto max-w-2xl text-center">
      <p class="ov-eyebrow">Why GridWise</p>
      <h2 id="why" class="ov-h2 mt-3">Everything a data-heavy app needs, <span class="gw-gradient-text">already wired up</span></h2>
      <p class="ov-lead mt-4">Each card below is a live grid. Click, sort, filter and scroll them.</p>
    </Reveal>

    <div class="ov-bento mt-14">
      <BentoCard icon="rows" title="100,000 rows, smooth" to="/features/virtualization" delay={0} class="lg:col-span-4 lg:row-span-2">
        Rows and columns are virtualized with TanStack Virtual, so only what's on screen is in the DOM, however much data you load.
        {#snippet demo()}
          <LazyMount height={430} label="virtualized grid"><MiniDemos demo="virtual" /></LazyMount>
        {/snippet}
      </BentoCard>

      <BentoCard icon="bolt" title="Small for what it does" delay={1} class="lg:col-span-2">
        <p class="ov-stat mt-3">{TOTAL}<span class="text-2xl"> kB</span></p>
        <ul class="mt-5 space-y-3">
          {#each SIZES as s (s.label)}
            <li>
              <div class="mb-1 flex justify-between text-xs">
                <span>{s.label}</span>
                <span class="font-semibold text-heading tabular-nums">{s.kb} kB</span>
              </div>
              <div class="ov-bar"><span style:width="{Math.max(3, (s.kb / TOTAL) * 100)}%"></span></div>
            </li>
          {/each}
        </ul>
        <p class="mt-4 text-xs">Minified and brotli-compressed, Svelte excluded. Checked by size-limit on every push.</p>
      </BentoCard>

      <BentoCard icon="a11y" title="Keyboard and screen reader first" to="/hotkeys" delay={2} class="lg:col-span-2">
        <p>
          ARIA <code class="font-mono text-xs">grid</code> and <code class="font-mono text-xs">treegrid</code> roles, full keyboard navigation,
          configurable hotkeys, right-to-left layouts and axe checks in CI.
        </p>
        <div class="mt-4">
          <div class="flex flex-wrap gap-1.5" aria-hidden="true">
            {#each KEYS as k, n (k)}
              <kbd class="ov-kbd transition-all {n === active ? 'is-active' : ''}">{k}</kbd>
            {/each}
          </div>
        </div>
      </BentoCard>

      <BentoCard icon="filter" title="Sort and filter anything" to="/features/filtering" delay={0} class="lg:col-span-2">
        Multi-column sort, text, number, date and set filters, floating filters and quick search.
        {#snippet demo()}
          <LazyMount height={240} label="filterable grid"><MiniDemos demo="filter" /></LazyMount>
        {/snippet}
      </BentoCard>

      <BentoCard icon="group" title="Group and total" to="/advanced/row-grouping" delay={1} class="lg:col-span-2">
        Group rows by any column, on the client or the server, with sums, averages and counts.
        {#snippet demo()}
          <LazyMount height={240} label="grouped grid"><MiniDemos demo="grouping" /></LazyMount>
        {/snippet}
      </BentoCard>

      <BentoCard icon="copy" title="Copy like a spreadsheet" to="/features/cell-range" delay={2} class="lg:col-span-2">
        Drag across cells and press <kbd class="font-mono text-xs">Ctrl C</kbd>. Export CSV or Excel from the toolbar.
        {#snippet demo()}
          <LazyMount height={240} label="cell range grid"><MiniDemos demo="range" /></LazyMount>
        {/snippet}
      </BentoCard>

      <BentoCard icon="palette" title="Make it yours" to="/theming" delay={0} class="lg:col-span-3">
        Design tokens, dark mode, three densities and presets for Material, Ant Design, Bootstrap, Chakra and shadcn/ui.
        {#snippet demo()}
          <LazyMount height={250} label="themed grid"><MiniDemos demo="theme" /></LazyMount>
        {/snippet}
      </BentoCard>

      <BentoCard icon="ts" title="Typed end to end" to="/api/props" delay={1} class="lg:col-span-3">
        Columns, rows, callbacks and the grid's methods all carry your row type, from the first column to the last selected row.
        {#snippet demo()}
          <CodeBlock code={TS_SNIPPET} lang="ts" />
        {/snippet}
      </BentoCard>
    </div>
  </div>
</section>
