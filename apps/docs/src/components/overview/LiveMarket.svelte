<!--
  The hero's live demo (React's LiveMarket): mock quotes ticking thousands of cells a second through one grid, with the
  frame rate and render time measured live in the reader's browser.
-->
<script lang="ts" module>
  import { DataGrid, renderComponent, renderSnippet, type GridColumnDef, type ThemeOverrides } from '@gridwise/svelte';
  import { gridwiseTheme } from '#lib/gridTheme.ts';
  import { allSidebarTabs, allToolbarControls } from '../../examples/toolbar';
  import Flash from './Flash.svelte';
  import { CELLS_PER_CHANGE, createQuotes, tick, type Quote } from './market';

  const ROW_OPTIONS = [1_000, 10_000, 100_000] as const;
  /** Row changes per second. Each changed row updates 6 cells. */
  const SPEED_OPTIONS = [200, 1_000, 2_000, 5_000, 10_000] as const;
  const TICK_MS = 100;

  const money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pct = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero' });
  const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
  const whole = new Intl.NumberFormat('en-US');

  function sparkPoints(values: number[]): string {
    let min = Infinity;
    let max = -Infinity;
    for (const v of values) {
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const span = max - min || 1;
    return values.map((v, i) => `${((i / (values.length - 1)) * 96).toFixed(1)},${(22 - 2 - ((v - min) / span) * (22 - 4)).toFixed(1)}`).join(' ');
  }

  /** The brand grid theme with a softer radius for the hero frame. */
  const marketTheme: ThemeOverrides = {
    ...gridwiseTheme,
    name: 'overview-market',
    light: { ...gridwiseTheme.light, radius: '14px' },
    dark: { ...gridwiseTheme.dark, radius: '14px' },
  };

  const initialConfig = { columnPinning: { left: ['symbol'], right: [] } };

  interface Stats {
    cellsPerSec: number;
    fps: number;
    renderMs: number;
  }
</script>

<script lang="ts">
  import { tick as settled } from 'svelte';
  import { theme as site } from '#lib/theme.svelte.ts';

  const flash = (q: Quote, text: string) => renderComponent(Flash, { quote: q, text });

  const columns: GridColumnDef<Quote>[] = [
    { accessorKey: 'symbol', header: 'Symbol', size: 96, cell: ({ getValue }) => renderSnippet(symbolCell, getValue() as string) },
    { accessorKey: 'name', header: 'Company', size: 150 },
    { accessorKey: 'sector', header: 'Sector', size: 110, meta: { filterType: 'set' } },
    {
      accessorKey: 'price',
      header: 'Price',
      size: 104,
      meta: { dataType: 'number', filterType: 'number' },
      cell: ({ row }) => flash(row.original, money.format(row.original.price)),
    },
    {
      accessorKey: 'change',
      header: 'Change',
      size: 100,
      meta: { dataType: 'number', filterType: 'number' },
      cell: ({ row }) => renderSnippet(changeCell, row.original.change),
    },
    {
      accessorKey: 'changePct',
      header: 'Change %',
      size: 104,
      meta: { dataType: 'number', filterType: 'number', valueFormatter: (v) => pct.format(v as number) },
      cell: ({ row }) => renderSnippet(changePctCell, row.original.changePct),
    },
    {
      id: 'trend',
      header: 'Trend',
      size: 110,
      accessorFn: (q) => q.history,
      meta: { sortable: false, filterable: false, exportable: false, align: 'center' },
      cell: ({ row }) => renderSnippet(sparkline, row.original),
    },
    {
      accessorKey: 'bid',
      header: 'Bid',
      size: 88,
      meta: { dataType: 'number', filterType: 'number' },
      cell: ({ row }) => flash(row.original, money.format(row.original.bid)),
    },
    {
      accessorKey: 'ask',
      header: 'Ask',
      size: 88,
      meta: { dataType: 'number', filterType: 'number' },
      cell: ({ row }) => flash(row.original, money.format(row.original.ask)),
    },
    {
      accessorKey: 'volume',
      header: 'Volume',
      size: 92,
      meta: { dataType: 'number', filterType: 'number', valueFormatter: (v) => compact.format(v as number) },
    },
  ];

  let rowCount = $state<(typeof ROW_OPTIONS)[number]>(10_000);
  let speed = $state<(typeof SPEED_OPTIONS)[number]>(2_000);
  let paused = $state(false);
  let visible = $state(true);
  // Up to 100k rows replaced every tick: never deep-proxied.
  let quotes = $state.raw(createQuotes(10_000));
  let stats = $state<Stats>({ cellsPerSec: 0, fps: 0, renderMs: 0 });
  const running = $derived(!paused && visible);

  // Measurements, kept out of reactive state so measuring doesn't cause extra renders.
  let renderTimes: number[] = [];
  let cellsThisSecond = 0;

  function setRows(n: (typeof ROW_OPTIONS)[number]) {
    rowCount = n;
    quotes = createQuotes(n);
  }

  // Don't burn CPU while the demo is scrolled away or the tab is hidden.
  function watchVisibility(el: HTMLElement) {
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => (visible = !!entry?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }

  $effect(() => {
    if (!running) return;
    const changes = Math.max(1, Math.round((speed * TICK_MS) / 1000));
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const start = performance.now();
      cellsThisSecond += changes * CELLS_PER_CHANGE;
      quotes = tick(quotes, changes, start);
      // Resolves once Svelte has applied the new rows to the DOM: that's the render cost of one tick.
      void settled().then(() => renderTimes.push(performance.now() - start));
    }, TICK_MS);
    return () => window.clearInterval(id);
  });

  // Frames per second, measured with requestAnimationFrame; stats refresh once a second.
  $effect(() => {
    let frames = 0;
    let last = performance.now();
    let raf = requestAnimationFrame(function loop(now) {
      frames++;
      if (now - last >= 1000) {
        const renderMs = renderTimes.length ? renderTimes.reduce((a, b) => a + b, 0) / renderTimes.length : 0;
        const secs = (now - last) / 1000;
        stats = { cellsPerSec: Math.round(cellsThisSecond / secs), fps: Math.round(frames / secs), renderMs };
        frames = 0;
        last = now;
        renderTimes = [];
        cellsThisSecond = 0;
      }
      raf = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(raf);
  });
</script>

{#snippet symbolCell(symbol: string)}<span class="font-semibold">{symbol}</span>{/snippet}

{#snippet changeCell(c: number)}
  <span class={c >= 0 ? 'ov-up' : 'ov-down'}
    ><span aria-hidden="true">{c >= 0 ? '▲ ' : '▼ '}</span>{money.format(Math.abs(c))}<span class="sr-only">{c >= 0 ? ' up' : ' down'}</span></span
  >
{/snippet}

{#snippet changePctCell(c: number)}<span class="ov-pill {c >= 0 ? 'ov-pill-up' : 'ov-pill-down'}">{pct.format(c)}</span>{/snippet}

{#snippet sparkline(q: Quote)}
  {#if q.history.length >= 2}
    <svg width="96" height="22" viewBox="0 0 96 22" aria-hidden="true" class={q.change >= 0 ? 'ov-up' : 'ov-down'}>
      <polyline points={sparkPoints(q.history)} fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" />
    </svg>
  {/if}
{/snippet}

<section {@attach watchVisibility} aria-label="Live demo" class="ov-live">
  <div class="ov-live-bar">
    <div class="ov-controls">
      <fieldset class="ov-segmented">
        <legend class="ov-control-label">Rows</legend>
        {#each ROW_OPTIONS as n (n)}
          <label>
            <input type="radio" name="ov-rows" value={n} checked={rowCount === n} onchange={() => setRows(n)} />
            <span>{compact.format(n)}</span>
          </label>
        {/each}
      </fieldset>
      <label class="ov-select">
        <span class="ov-control-label">Row updates</span>
        <select value={speed} onchange={(e) => (speed = Number(e.currentTarget.value) as (typeof SPEED_OPTIONS)[number])}>
          {#each SPEED_OPTIONS as s (s)}
            <option value={s}>{whole.format(s)} / sec</option>
          {/each}
        </select>
      </label>
      <button type="button" class="ov-button" aria-pressed={paused} onclick={() => (paused = !paused)}>{paused ? 'Resume' : 'Pause'}</button>
    </div>
    <dl class="ov-stats" aria-live="off">
      <div>
        <dt>Cell updates / sec</dt>
        <dd>{running ? whole.format(stats.cellsPerSec) : '0'}</dd>
      </div>
      <div>
        <dt>Frames / sec</dt>
        <dd>{stats.fps}</dd>
      </div>
      <div>
        <dt>Render per update</dt>
        <dd>{running && stats.renderMs ? `${stats.renderMs.toFixed(1)} ms` : '–'}</dd>
      </div>
    </dl>
  </div>
  <!-- Its own theme and the site's mode, outside the example frame as in React (no provider, no RTL toggle); hidden on
    a dark page until that mode is known (app.css). -->
  <div data-example-demo data-theme-ready={site.started || undefined}>
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      {columns}
      data={quotes}
      getRowId={(q) => q.id}
      theme={marketTheme}
      colorMode={site.mode}
      {initialConfig}
      classNames={{ root: 'ov-live-grid tabular-nums' }}
      height={520}
      aria-label="Live market prices (mock data)"
    />
  </div>
  <p class="ov-footnote">
    Mock prices, generated in your browser. Sort, filter, resize or scroll while it runs: the numbers above are measured live on your
    machine.
  </p>
</section>
