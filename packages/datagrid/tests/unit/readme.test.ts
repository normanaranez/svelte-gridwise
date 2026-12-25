// @vitest-environment node
// The root README is also the npm page (`prepack` copies it into the package), so it must stand alone there.
import { readFileSync } from 'node:fs';
import { COMING_SOON, type ComingSoonEntry } from '../../src/core/comingSoon';

const readme = readFileSync(new URL('../../../../README.md', import.meta.url), 'utf8');
/** Whether a section names the entry: the full name in backticks; a ref method may be written called (`openShortcuts()`). */
const names = (text: string, { kind, name }: ComingSoonEntry) =>
  new RegExp(`\`${name.replace(/\./g, '\\.')}${kind === 'ref' ? '(\\(\\))?' : ''}\``).test(text);

const section = (title: string) => {
  const start = readme.indexOf(`\n## ${title}\n`);
  expect(start, `section "${title}"`).toBeGreaterThan(-1);
  const end = readme.indexOf('\n## ', start + 1);
  return readme.slice(start, end === -1 ? undefined : end);
};

describe('README', () => {
  it('uses only absolute links, which also work on npm', () => {
    const targets = [...readme.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]!);
    expect(targets.length).toBeGreaterThan(0);
    for (const t of targets) expect(t, t).toMatch(/^(https:\/\/|#)/);
    // In-page anchors point at headings that exist.
    for (const t of targets.filter((x) => x.startsWith('#'))) {
      const slugs = [...readme.matchAll(/^#{2,3} (.+)$/gm)].map((m) => m[1]!.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-'));
      expect(slugs, t).toContain(t.slice(1));
    }
  });

  it('lists every unfinished name under "Coming soon", and none under "Available now"', () => {
    const soon = section('Coming soon');
    const now = section('Available now');
    for (const entry of COMING_SOON) {
      expect(names(soon, entry), entry.name).toBe(true);
      expect(names(now, entry), entry.name).toBe(false);
    }
  });

  it('finds an unfinished name the way the list check above reads it', () => {
    // The list is empty since the shortcuts dialog landed; these entries stand in for the next one.
    const ref: ComingSoonEntry = { kind: 'ref', name: 'openShortcuts' };
    const prop: ComingSoonEntry = { kind: 'prop', name: 'toolbarControls.shortcuts', used: () => true };
    expect(names('call `openShortcuts()`', ref)).toBe(true);
    expect(names('call `openShortcuts`', ref)).toBe(true);
    expect(names('call openShortcuts()', ref)).toBe(false);
    expect(names('set `toolbarControls.shortcuts`', prop)).toBe(true);
    expect(names('set `toolbarControls.shortcuts()`', prop)).toBe(false);
    expect(names('set `toolbarControlsXshortcuts`', prop)).toBe(false);
  });

  it('states the Svelte peer minimum the package declares', () => {
    const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
    const min = (pkg.peerDependencies.svelte as string).replace(/^\^/, '').split('.').slice(0, 2).join('.');
    expect(section('Install')).toContain(`Svelte ${min} or newer`);
  });

  it('lists the keyboard and accessibility pass as done: not coming, not a known limit', () => {
    expect(section('Coming soon')).not.toContain('Keyboard and accessibility pass');
    expect(section('Known limits')).not.toContain("Keyboard navigation and accessibility aren't finished");
    expect(section('Available now')).toContain('Hotkeys');
  });

  it('gives no finished name as an example of the coming-soon warning', () => {
    // The status note once quoted `openShortcuts`' warning; the shortcuts dialog has landed.
    const intro = readme.slice(0, readme.indexOf('\n## '));
    for (const name of ['openShortcuts', 'toolbarControls.shortcuts', 'hotkeys.bindings.help']) expect(intro, name).not.toContain(name);
  });

  it('lists the shortcuts dialog as available now', () => {
    const now = section('Available now');
    for (const name of ['`toolbarControls.shortcuts`', '`openShortcuts()`', '`Shift+/`']) expect(now).toContain(name);
  });

  it('lists the theme provider, the locale and right-to-left layouts as available now (Step C group 15)', () => {
    const now = section('Available now');
    expect(now).toContain('`DataGridThemeProvider`');
    expect(now).toContain('`locale`');
    expect(now).toContain('`dir="rtl"`');
    expect(section('Coming soon')).not.toContain('DataGridThemeProvider');
    expect(section('Known limits')).not.toContain("Arrow keys in right-to-left layouts aren't verified yet");
  });

  it('lists bind:config as available now, and nothing as coming soon (Q1)', () => {
    expect(section('Available now')).toContain('`bind:config`');
    const soon = section('Coming soon');
    expect(soon).not.toContain('bind:config');
    expect(soon.match(/^- /gm)).toBeNull();
    // The intro no longer promises features that are still coming.
    const intro = readme.slice(0, readme.indexOf('\n## '));
    expect(intro).not.toMatch(/still coming|not in it yet/);
  });

  it('no longer lists what the Phase 6 grid e2e checks as open: column pointer drags, the fill handle, fitColumns refits', () => {
    const limits = section('Known limits');
    expect(limits).not.toContain('`fitColumns` refitting when the grid resizes');
    expect(limits).not.toMatch(/dragging columns[^.]*with the keyboard only/);
    expect(limits).not.toMatch(/the fill handle with\s+simulated pointer events/);
  });

  it('no longer lists what the Phase 6 feature e2e checks as open: chip and row pointer drags, sticky scroll padding', () => {
    const limits = section('Known limits');
    expect(limits).not.toMatch(/Pointer dragging of group-panel chips/);
    expect(limits).not.toMatch(/row drag with simulated pointer/);
    expect(limits).not.toContain('the scroll padding under sticky rows');
  });

  it('heads the browser-test limit by what is still untested, not "few browser tests" (Phase 6 ported every React e2e spec)', () => {
    const limits = section('Known limits');
    expect(limits).not.toMatch(/Few browser/);
    // Phase 7: the sidebar tree's pointer drag has its e2e (`e2e/grid.spec.ts`), so it is no longer a limit.
    expect(limits).not.toMatch(/Sidebar column pointer drags aren't browser-tested/);
  });

  it('drops the early-release framing and the open parity checks once every library parity row is done (Phase 7)', () => {
    const parity = readFileSync(new URL('../../../../docs/FEATURE_PARITY.md', import.meta.url), 'utf8');
    const library = parity.slice(parity.indexOf('\n## 1. '), parity.indexOf('\n## 8. '));
    expect(library.split('\n').filter((l) => l.startsWith('|') && /☐|◐/.test(l))).toEqual([]);
    const intro = readme.slice(0, readme.indexOf('\n## '));
    expect(intro).not.toMatch(/early release/i);
    expect(intro).not.toContain('not every detail of the parity is tested');
    expect(intro).toContain('https://github.com/normanaranez/svelte-gridwise/blob/master/docs/FEATURE_PARITY.md');
    expect(section('Known limits')).not.toMatch(/parity checks are still open/);
  });

  it('names what still differs from React in Known limits: dragged items do not slide aside (D51)', () => {
    expect(section('Known limits')).toMatch(/\*\*Dragged items don't slide aside\.\*\*/);
  });

  it('names the parity checks still open while docs/FEATURE_PARITY.md has library rows not done', () => {
    const parity = readFileSync(new URL('../../../../docs/FEATURE_PARITY.md', import.meta.url), 'utf8');
    // Sections 1–7 are the library itself (exports, API, locale, styling, hotkeys, behaviours).
    const library = parity.slice(parity.indexOf('\n## 1. '), parity.indexOf('\n## 8. '));
    const open = library.split('\n').filter((l) => l.startsWith('|') && /☐|◐/.test(l));
    if (open.length === 0) return;
    const intro = readme.slice(0, readme.indexOf('\n## '));
    // Every feature is implemented (the unfinished list is empty), but not every parity row is tested yet.
    expect(intro).not.toContain('Every feature of `@gridwise/react` is in this release;');
    expect(section('Known limits')).toContain('https://github.com/normanaranez/svelte-gridwise/blob/master/docs/FEATURE_PARITY.md');
  });
});
