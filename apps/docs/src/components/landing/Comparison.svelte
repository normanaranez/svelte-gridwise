<!--
  React's comparison table without its MUI X column: MUI X is a React-only grid, so it isn't a choice for a Svelte app,
  and no Svelte grid's facts have been checked against its docs yet. AG Grid Community (plain JavaScript, used from
  Svelte) and TanStack Table (which has a Svelte adapter) stay, with the facts and sources React checked on 2026-12-11.
  GridWise cells describe what @gridwise/svelte ships today; nothing in this table is on its unfinished list.
-->
<script lang="ts" module>
  type Cell = { v: 'yes' } | { v: 'paid'; tier: string } | { v: 'partial'; note: string } | { v: 'logic' } | { v: 'no'; note?: string };

  const yes: Cell = { v: 'yes' };
  const logic: Cell = { v: 'logic' };
  const no: Cell = { v: 'no' };
  const paid = (tier: string): Cell => ({ v: 'paid', tier });
  const partial = (note: string): Cell => ({ v: 'partial', note });

  const PRODUCTS = ['GridWise', 'AG Grid Community', 'TanStack Table'] as const;

  const ROWS: { feature: string; cells: [Cell, Cell, Cell] }[] = [
    { feature: 'Row virtualization', cells: [yes, yes, logic] },
    { feature: 'Column virtualization', cells: [yes, yes, logic] },
    { feature: 'Multi-column sorting', cells: [yes, yes, logic] },
    { feature: 'Set (checkbox list) filters', cells: [yes, paid('Enterprise'), logic] },
    { feature: 'Multi-row checkbox selection', cells: [yes, yes, logic] },
    { feature: 'Drag-and-drop column reordering', cells: [yes, yes, logic] },
    { feature: 'Column pinning', cells: [yes, yes, logic] },
    { feature: 'Grouped column headers', cells: [yes, yes, logic] },
    { feature: 'Row grouping & aggregation', cells: [yes, paid('Enterprise'), logic] },
    { feature: 'Tree data', cells: [yes, paid('Enterprise'), logic] },
    { feature: 'CSV export', cells: [yes, yes, no] },
    { feature: 'Excel (.xlsx) export', cells: [yes, paid('Enterprise'), no] },
    { feature: 'Cell range selection + copy', cells: [yes, paid('Enterprise'), partial('Range logic; you write the clipboard code')] },
    { feature: 'Right-to-left layouts', cells: [yes, yes, partial('RTL-aware pinning and resizing')] },
    { feature: 'Cell editing', cells: [yes, yes, no] },
    { feature: 'Master-detail rows', cells: [yes, paid('Enterprise'), logic] },
    { feature: 'Free-tier license', cells: [partial('MIT'), partial('MIT'), partial('MIT')] },
  ];

  const SOURCES = [
    ['AG Grid: Community vs Enterprise', 'https://www.ag-grid.com/react-data-grid/community-vs-enterprise/'],
    ['AG Grid: row sorting', 'https://www.ag-grid.com/react-data-grid/row-sorting/'],
    ['AG Grid: filtering', 'https://www.ag-grid.com/react-data-grid/filtering/'],
    ['AG Grid: CSV export', 'https://www.ag-grid.com/react-data-grid/csv-export/'],
    ['AG Grid: RTL', 'https://www.ag-grid.com/react-data-grid/rtl/'],
    ['TanStack Table: overview', 'https://tanstack.com/table/latest/docs/overview'],
    ['TanStack Table: cell selection', 'https://tanstack.com/table/latest/docs/framework/react/guide/cell-selection'],
  ] as const;
</script>

<script lang="ts">
  import Reveal from './Reveal.svelte';
</script>

{#snippet check()}
  <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true" class="text-gw-blue-700 dark:text-gw-mint-400">
    <circle cx="8" cy="8" r="7.25" fill="currentColor" opacity="0.18" />
    <path d="M4.75 8.25 7 10.5l4.25-4.75" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
{/snippet}

{#snippet cellView(cell: Cell)}
  {#if cell.v === 'yes'}
    <span class="inline-flex items-center gap-1.5">{@render check()}<span class="sr-only">Yes</span></span>
  {:else if cell.v === 'paid'}
    <span class="rounded-full border border-line px-2 py-0.5 text-xs font-semibold text-fg-muted">{cell.tier}</span>
  {:else if cell.v === 'partial'}
    <span class="text-xs">{cell.note}</span>
  {:else if cell.v === 'logic'}
    <span class="text-xs text-fg-muted">Logic only</span>
  {:else}
    <span class="text-xs text-fg-muted">{cell.note ?? 'No'}</span>
  {/if}
{/snippet}

<section class="ov-section" aria-labelledby="compare">
  <div class="ov-container">
    <Reveal class="mx-auto max-w-2xl text-center">
      <p class="ov-eyebrow">How it compares</p>
      <h2 id="compare" class="ov-h2 mt-3">The features other grids <span class="gw-gradient-text">charge for</span></h2>
      <p class="ov-lead mt-4">
        Free tiers only. A tier name means the feature needs that paid plan; "logic only" means you build the UI yourself.
      </p>
    </Reveal>
    <!--
      relative: the screen-reader-only labels are absolutely positioned and must stay inside the scroll box. The box
      scrolls sideways on narrow screens, so it takes focus for keyboard scrolling, as the docs' markdown tables do.
    -->
    <Reveal class="gw-card relative mt-12 overflow-x-auto" tabindex={0}>
      <table class="w-full min-w-[40rem] border-collapse text-sm">
        <caption class="sr-only">Feature comparison of GridWise and the free tiers of other data grids</caption>
        <thead>
          <tr class="border-b border-line">
            <th scope="col" class="px-5 py-4 text-start font-semibold text-fg-muted">Feature</th>
            {#each PRODUCTS as p, n (p)}
              <th scope="col" class="px-4 py-4 text-start font-display font-bold text-heading {n === 0 ? 'bg-gw-blue-500/10' : ''}">
                {#if n === 0}<span class="gw-gradient-text">{p}</span>{:else}{p}{/if}
              </th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each ROWS as row (row.feature)}
            <tr class="border-b border-line last:border-0 hover:bg-hover">
              <th scope="row" class="px-5 py-3 text-start font-medium text-heading">{row.feature}</th>
              {#each row.cells as c, n (n)}
                <td class="px-4 py-3 align-middle {n === 0 ? 'bg-gw-blue-500/10' : ''}">{@render cellView(c)}</td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </Reveal>
    <details class="mt-5 text-sm text-fg-muted">
      <summary class="cursor-pointer font-medium text-heading">Sources (checked 11 December 2026)</summary>
      <ul class="mt-3 grid gap-1.5 sm:grid-cols-2">
        {#each SOURCES as [label, url] (url)}
          <li><a href={url} target="_blank" rel="noreferrer" class="text-link underline-offset-2 hover:underline">{label}</a></li>
        {/each}
      </ul>
      <p class="mt-3">
        Spot something out of date?
        <a href="https://github.com/normanaranez/svelte-gridwise/issues/new" target="_blank" rel="noreferrer" class="text-link underline"
          >Open an issue</a
        >
        and it will be fixed.
      </p>
    </details>
  </div>
</section>
