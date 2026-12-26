// Page statuses (Step B): a page is `ready` when what it documents works, `soon` when it doesn't yet. They must agree
// with the library's unfinished list and with the "Features still coming" list on the Versioning page (CLAUDE.md rule 14).
// That list lived in the README until the README took exactly react-gridwise's headings, which have none (D54).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { COMING_SOON, type ComingSoonEntry } from '../../../packages/datagrid/src/core/comingSoon';
import { featureStatus, reactUrl, soonParts, statusesFor, statusOf } from '../src/featureStatus';
import { pages } from '../src/nav';
import { examplesIn, siblingsIn } from './exampleRefs';

const readme = readFileSync(new URL('../../../README.md', import.meta.url), 'utf8');
const versioning = readFileSync(new URL('../src/routes/versioning/+page.svx', import.meta.url), 'utf8');
/** The Versioning page's "Features still coming" section, up to the next `##` heading. */
const comingSoon = (() => {
  const start = versioning.indexOf('\n## Features still coming\n');
  if (start === -1) throw new Error('versioning/+page.svx: no "## Features still coming" section');
  const next = versioning.indexOf('\n## ', start + 1);
  return versioning.slice(start, next === -1 ? undefined : next);
})();
/** The bold lead of each bullet in that section. */
const listedItems = [...comingSoon.matchAll(/^- \*\*(.+?)\*\*/gm)].map((m) => m[1]!.replace(/`/g, '').replace(/[:,]$/, '').trim());

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Where an unfinished name shows up in source as code: `x`, <code>x</code>, `x: …`, `x={…}`, a ref method called on
 * a grid (`grid.x()`, `grid?.x()`), or a prop field written as shorthand (`{ x }`, `{ a, x, }`). `entries` is the
 * library's list, or the self-tests' sample.
 */
function mentions(source: string, name: string, entries: readonly ComingSoonEntry[] = COMING_SOON): number[] {
  const leaf = name.slice(name.lastIndexOf('.') + 1).replace(/[^\w:]/g, '');
  const kind = entries.find((e) => e.name === name)?.kind;
  // `shortcuts:` must not match inside a longer word (`openShortcuts:` is its own entry), nor a word end
  // (`openShortcutsLater`). A ref method may follow `.` or `?.`; anything else may not follow a dot.
  const before = kind === 'ref' ? '(?<!\\w)' : '(?<![\\w.])';
  const after = (form: string) => (/\w$/.test(form) ? '(?!\\w)' : '');
  const patterns = [name, `\`${leaf}\``, `<code>${leaf}</code>`, `${leaf}:`, `${leaf}=`].map(
    (form) => `${before}${escape(form)}${after(form)}`,
  );
  // Shorthand only between `{`/`,` and `,`/`}`, so prose ("keyboard shortcuts, menus") stays out.
  if (kind === 'prop') patterns.push(`(?<=[{,]\\s*)${escape(leaf)}(?=\\s*[,}])`);
  const spans: [number, number][] = [];
  for (const pattern of patterns) {
    for (const m of source.matchAll(new RegExp(pattern, 'g'))) spans.push([m.index, m.index + m[0].length]);
  }
  // One mention per place: `openShortcuts` matches both the bare name and the backticked form.
  spans.sort((a, b) => a[0] - b[0]);
  const at: number[] = [];
  let end = -1;
  for (const [s, e] of spans) {
    if (s >= end) at.push(s);
    end = Math.max(end, e);
  }
  return at;
}

/** The overview's components: its +page.svelte is only their frame. */
const overviewParts = ['landing', 'overview'].flatMap((dir) => {
  const at = new URL(`../src/components/${dir}/`, import.meta.url);
  return readdirSync(at).filter((f) => f.endsWith('.svelte')).map((f) => new URL(f, at));
});

/** A page's own source: its .svx, or for the overview its +page.svelte and components (one string). */
function pageSources(slug: string): string | undefined {
  const dir = new URL(`../src/routes/${slug ? `${slug}/` : ''}`, import.meta.url);
  const files = [new URL('+page.svx', dir), new URL('+page.svelte', dir), ...(slug === '' ? overviewParts : [])].filter((f) => existsSync(f));
  return files.length ? files.map((f) => readFileSync(f, 'utf8')).join('\n') : undefined;
}

const readExample = (name: string) => readFileSync(new URL(`../src/examples/${name}.svelte`, import.meta.url), 'utf8');

/** The examples a page renders (exampleRefs.ts), with the examples those render themselves. */
function pageExamples(slug: string): string[] {
  const found = new Set(examplesIn(pageSources(slug) ?? ''));
  for (const name of found) for (const sibling of siblingsIn(readExample(name))) found.add(sibling);
  return [...found];
}

/**
 * An example's code with its comments blanked (same length, so positions hold). An example has no <Soon>: a comment
 * is where it may say a feature is coming.
 */
function codeOf(source: string): string {
  return source.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(?<![:'"\w])\/\/.*/g, (c) => c.replace(/[^\n]/g, ' '));
}

/** The `[start, end)` spans of every `<Soon …>…</Soon>` block. */
function soonBlocks(source: string): [number, number][] {
  return [...source.matchAll(/<Soon\b[\s\S]*?<\/Soon>/g)].map((m) => [m.index, m.index + m[0].length]);
}

/**
 * The scanner's self-tests read these: the shortcuts dialog's names, which were the list's entries until it landed and
 * stand in for the next unfinished names.
 */
const SAMPLE: ComingSoonEntry[] = [
  { kind: 'prop', name: 'toolbarControls.shortcuts', used: () => true },
  { kind: 'prop', name: 'hotkeys.bindings.help', used: () => true },
  { kind: 'ref', name: 'openShortcuts' },
];

/** The listed items with no page of their own in `parts` (an item's page must exist). */
const unplaced = (items: readonly string[], parts: Record<string, string>) =>
  items.filter((item) => !(item in parts) || !pages.some((p) => p.slug === parts[item]));
/** The soon pages no listed item points to. */
const unlisted = (statuses: Record<string, string>, parts: Record<string, string>) =>
  Object.entries(statuses)
    .filter(([slug, status]) => status === 'soon' && !Object.values(parts).includes(slug))
    .map(([slug]) => slug);
/** `soonParts` as it was until bind:config landed, the sample for the checks above. */
const SAMPLE_PARTS: Record<string, string> = { 'bind:config': 'features/persistence' };

describe('featureStatus', () => {
  it('has a status for every page and for nothing else', () => {
    expect(Object.keys(featureStatus).sort()).toEqual(pages.map((p) => p.slug).sort());
  });

  it('marks Hotkeys ready now that the keyboard and accessibility pass has landed', () => {
    expect(listedItems).not.toContain('Keyboard and accessibility pass');
    expect(soonParts).not.toHaveProperty('Keyboard and accessibility pass');
    expect(statusOf('hotkeys')).toBe('ready');
  });

  it('documents DataGridThemeProvider on the Theming page now that it has landed (Step C group 15)', () => {
    expect(listedItems).not.toContain('DataGridThemeProvider');
    expect(soonParts).not.toHaveProperty('DataGridThemeProvider');
    const theming = pageSources('theming')!;
    expect(soonBlocks(theming)).toEqual([]);
    expect(theming).toContain('<DataGridThemeProvider theme={themes.material} colorMode="dark">');
  });

  it('documents bind:config on the Config Persistence page now that it has landed (Q1)', () => {
    expect(listedItems).not.toContain('bind:config');
    expect(soonParts).not.toHaveProperty('bind:config');
    const persistence = pageSources('features/persistence')!;
    expect(soonBlocks(persistence)).toEqual([]);
    expect(persistence).toContain('## Two-way binding');
    expect(persistence).toContain('<Example name="BindConfig"');
    expect(readExample('BindConfig')).toContain('bind:config');
  });

  it('has nothing coming soon: no listed item, no <Soon> part, no soon page', () => {
    expect(listedItems).toEqual([]);
    expect(soonParts).toEqual({});
    expect(comingSoon).toMatch(/Nothing right now/);
  });

  it('lists every unfinished name on the Versioning page, and the README advertises none (D54)', () => {
    for (const { name } of COMING_SOON) expect(mentions(comingSoon, name).length, name).toBeGreaterThan(0);
    for (const { name } of COMING_SOON) expect(mentions(readme, name), name).toEqual([]);
    // The README has react-gridwise's headings only, so no list of its own to keep in step.
    expect(readme).not.toMatch(/^#{2,3} Coming soon$/m);
    // The coming-soon page body points at this list, on the site, not at the README.
    const body = readFileSync(new URL('../src/lib/ComingSoon.svelte', import.meta.url), 'utf8');
    expect(body).not.toMatch(/README/);
    expect(body).toContain("href('versioning#features-still-coming')");
  });

  it('has no soon page: what is still coming sits in <Soon> callouts on ready pages', () => {
    expect(Object.values(featureStatus)).not.toContain('soon');
  });

  it('marks a listed page soon and every other page ready', () => {
    // The page list the mechanism reads, with the last soon page as a sample.
    const sample = statusesFor(['hotkeys']);
    expect(sample.hotkeys).toBe('soon');
    expect(Object.keys(sample).sort()).toEqual(pages.map((p) => p.slug).sort());
    expect(Object.entries(sample).filter(([, s]) => s === 'soon')).toEqual([['hotkeys', 'soon']]);
  });

  it('keeps the shortcuts dialog off the unfinished list: it has landed', () => {
    const names = COMING_SOON.map((e) => e.name);
    for (const { name } of SAMPLE) expect(names).not.toContain(name);
  });

  it('places every "Features still coming" item on a page: a soon page, or a ready page that says it is coming', () => {
    expect(unplaced(listedItems, soonParts)).toEqual([]);
    // The list is empty since bind:config landed; its entry stands in for the next item.
    expect(unplaced(['bind:config'], SAMPLE_PARTS)).toEqual([]);
    expect(unplaced(['bind:config'], {})).toEqual(['bind:config']);
    expect(unplaced(['bind:config'], { 'bind:config': 'no/such-page' })).toEqual(['bind:config']);
  });

  it('has a soon page only for something the Versioning page lists as coming', () => {
    expect(unlisted(featureStatus, soonParts)).toEqual([]);
    // With the sample: a soon page that is some item's page passes; any other soon page doesn't.
    expect(unlisted(statusesFor(['features/persistence']), SAMPLE_PARTS)).toEqual([]);
    expect(unlisted(statusesFor(['hotkeys']), SAMPLE_PARTS)).toEqual(['hotkeys']);
  });

  it("links a page's React counterpart", () => {
    expect(reactUrl('hotkeys')).toBe('https://normanaranez.github.io/react-gridwise/hotkeys');
    expect(reactUrl('')).toBe('https://normanaranez.github.io/react-gridwise/');
  });

  it('puts every unfinished name a ready page mentions inside a <Soon> block', () => {
    const names = [...COMING_SOON.map((e) => e.name), ...listedItems];
    // Empty since bind:config landed; the self-tests below run the scan with a sample.
    const offenders: string[] = [];
    for (const page of pages) {
      if (statusOf(page.slug) !== 'ready') continue;
      const source = pageSources(page.slug);
      if (!source) continue;
      const blocks = soonBlocks(source);
      for (const name of names) {
        for (const at of mentions(source, name)) {
          if (!blocks.some(([start, end]) => at >= start && at < end)) offenders.push(`${page.slug || '/'}: ${name} at ${at}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('puts no unfinished name in an example a ready page renders, outside its comments', () => {
    const names = [...COMING_SOON.map((e) => e.name), ...listedItems];
    const offenders: string[] = [];
    for (const page of pages) {
      if (statusOf(page.slug) !== 'ready') continue;
      for (const example of pageExamples(page.slug)) {
        const code = codeOf(readExample(example));
        for (const name of names) {
          for (const at of mentions(code, name)) offenders.push(`${page.slug || '/'}: ${name} in examples/${example}.svelte at ${at}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('reads the examples a page renders: <Example name>, its files, tour tabs, direct imports and their own parts', () => {
    expect(pageExamples('getting-started')).toContain('BasicGrid');
    expect(pageExamples('advanced/cell-editing')).toContain('RatingEditor');
    expect(pageExamples('')).toEqual(expect.arrayContaining(['KitchenSink', 'KitchenSinkServer', 'TourCustom', 'TourTree', 'QuickStart']));
    // MasterDetail imports CustomerDetail itself.
    const withDetail = pages.find((p) => pageExamples(p.slug).includes('MasterDetail'));
    expect(withDetail && pageExamples(withDetail.slug)).toContain('CustomerDetail');
  });

  it('finds an unfinished name in example code, but not in its comments', () => {
    const example = [
      '<script lang="ts">',
      '  // The dialog (`openShortcuts`) is coming soon.',
      '  /* openShortcuts */',
      '  const open = () => grid?.openShortcuts();',
      '</script>',
      '<!-- toolbarControls={{ shortcuts: true }} -->',
      '<DataGrid toolbarControls={{ search, shortcuts }} />',
    ].join('\n');
    const code = codeOf(example);
    expect(mentions(code, 'openShortcuts', SAMPLE)).toHaveLength(1);
    expect(mentions(code, 'toolbarControls.shortcuts', SAMPLE)).toHaveLength(1);
    // Comments are blanked, not removed: positions still point into the file.
    expect(code).toHaveLength(example.length);
  });

  it('never shows a shared .ts helper as page source', () => {
    // toolbar.ts is React's byte-identical copy (drift-checked) with `shortcuts: true`; it is imported as data, and
    // <Example files> and the ?raw imports only show .svelte files, so its source never reaches a page.
    for (const page of pages) expect(pageSources(page.slug) ?? '', page.slug).not.toMatch(/examples\/\w+\.ts\?raw|files=\{\[[^\]]*\.ts'/);
  });

  it("reads the overview's components as its page source", () => {
    expect(pageSources('')).toContain('id="hero-title"');
    expect(pageSources('')).toContain('id="everything"');
  });

  it('finds an unfinished name outside a <Soon> block', () => {
    const source = 'Use `openShortcuts`.\n<Soon>`bind:config`</Soon>\ntoolbarControls={{ shortcuts: true }}';
    const blocks = soonBlocks(source);
    const outside = (name: string) => mentions(source, name, SAMPLE).filter((at) => !blocks.some(([s, e]) => at >= s && at < e));
    expect(outside('openShortcuts')).toHaveLength(1);
    expect(outside('bind:config')).toHaveLength(0);
    expect(outside('toolbarControls.shortcuts')).toHaveLength(1);
    expect(outside('hotkeys.bindings.help')).toHaveLength(0);
  });

  it('finds a ref method called on a grid, optional chaining included', () => {
    expect(mentions('onclick={() => grid.openShortcuts()}', 'openShortcuts', SAMPLE)).toHaveLength(1);
    expect(mentions('grid?.openShortcuts();', 'openShortcuts', SAMPLE)).toHaveLength(1);
    // Not inside a longer identifier.
    expect(mentions('grid.openShortcutsLater(); reopenShortcuts()', 'openShortcuts', SAMPLE)).toHaveLength(0);
  });

  it('finds a prop field written as shorthand', () => {
    expect(mentions('toolbarControls={{ shortcuts }}', 'toolbarControls.shortcuts', SAMPLE)).toHaveLength(1);
    expect(mentions('toolbarControls={{\n  search,\n  shortcuts,\n}}', 'toolbarControls.shortcuts', SAMPLE)).toHaveLength(1);
    expect(mentions('const controls = { search, shortcuts };', 'toolbarControls.shortcuts', SAMPLE)).toHaveLength(1);
    // Prose is not code.
    expect(mentions('Keyboard shortcuts, menus and filters.', 'toolbarControls.shortcuts', SAMPLE)).toHaveLength(0);
  });
});
