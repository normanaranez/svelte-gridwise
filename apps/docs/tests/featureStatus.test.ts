// Page statuses (Step B): a page is `ready` when what it documents works, `soon` when it doesn't yet. They must agree
// with the library's unfinished list and with the README's "Coming soon" list (CLAUDE.md rule 14).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { COMING_SOON } from '../../../packages/datagrid/src/core/comingSoon';
import { featureStatus, reactUrl, soonParts, statusOf } from '../src/featureStatus';
import { pages } from '../src/nav';

const readme = readFileSync(new URL('../../../README.md', import.meta.url), 'utf8');
const comingSoon = (() => {
  const start = readme.indexOf('\n## Coming soon\n');
  return readme.slice(start, readme.indexOf('\n## ', start + 1));
})();
/** The bold lead of each bullet in the README's Coming soon section. */
const readmeItems = [...comingSoon.matchAll(/^- \*\*(.+?)\*\*/gm)].map((m) => m[1]!.replace(/`/g, '').replace(/[:,]$/, '').trim());

/** Where an unfinished name shows up in page source as code: `x`, <code>x</code>, `x: …` or `x={…}`. */
function mentions(source: string, name: string): number[] {
  const leaf = name.slice(name.lastIndexOf('.') + 1).replace(/[^\w:]/g, '');
  const forms = [name, `\`${leaf}\``, `<code>${leaf}</code>`, `${leaf}:`, `${leaf}=`];
  const spans: [number, number][] = [];
  for (const form of forms) {
    // `shortcuts:` must not match inside a longer word (`openShortcuts:` is its own entry).
    const re = new RegExp(`(?<![\\w.])${form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g');
    for (const m of source.matchAll(re)) spans.push([m.index, m.index + m[0].length]);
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

/** The `[start, end)` spans of every `<Soon …>…</Soon>` block. */
function soonBlocks(source: string): [number, number][] {
  return [...source.matchAll(/<Soon\b[\s\S]*?<\/Soon>/g)].map((m) => [m.index, m.index + m[0].length]);
}

describe('featureStatus', () => {
  it('has a status for every page and for nothing else', () => {
    expect(Object.keys(featureStatus).sort()).toEqual(pages.map((p) => p.slug).sort());
  });

  it('marks Hotkeys coming soon while the shortcuts dialog is unfinished', () => {
    expect(COMING_SOON.some((e) => e.name === 'openShortcuts')).toBe(true);
    expect(statusOf('hotkeys')).toBe('soon');
  });

  it('places every README "Coming soon" item on a page: a soon page, or a ready page that says it is coming', () => {
    expect(readmeItems).toEqual(['Keyboard shortcuts dialog', 'DataGridThemeProvider', 'bind:config']);
    for (const item of readmeItems) {
      const slug = soonParts[item];
      expect(slug, item).toBeDefined();
      expect(pages.some((p) => p.slug === slug), item).toBe(true);
    }
  });

  it('has a soon page only for something the README lists as coming', () => {
    for (const [slug, status] of Object.entries(featureStatus)) {
      if (status === 'soon') expect(Object.values(soonParts), slug).toContain(slug);
    }
  });

  it("links a page's React counterpart", () => {
    expect(reactUrl('hotkeys')).toBe('https://normanaranez.github.io/react-gridwise/hotkeys');
    expect(reactUrl('')).toBe('https://normanaranez.github.io/react-gridwise/');
  });

  it('puts every unfinished name a ready page mentions inside a <Soon> block', () => {
    const names = [...COMING_SOON.map((e) => e.name), ...readmeItems];
    expect(names).toContain('openShortcuts');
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

  it("reads the overview's components as its page source", () => {
    expect(pageSources('')).toContain('id="hero-title"');
    expect(pageSources('')).toContain('id="everything"');
  });

  it('finds an unfinished name outside a <Soon> block', () => {
    const source = 'Use `openShortcuts`.\n<Soon>`bind:config`</Soon>\ntoolbarControls={{ shortcuts: true }}';
    const blocks = soonBlocks(source);
    const outside = (name: string) => mentions(source, name).filter((at) => !blocks.some(([s, e]) => at >= s && at < e));
    expect(outside('openShortcuts')).toHaveLength(1);
    expect(outside('bind:config')).toHaveLength(0);
    expect(outside('toolbarControls.shortcuts')).toHaveLength(1);
    expect(outside('hotkeys.bindings.help')).toHaveLength(0);
  });
});
