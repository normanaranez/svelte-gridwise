// Page statuses (Step B): a page is `ready` when what it documents works, `soon` when it doesn't yet. They must agree
// with the library's unfinished list and with the README's "Coming soon" list (CLAUDE.md rule 14).
import { readFileSync } from 'node:fs';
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
});
