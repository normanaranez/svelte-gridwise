// @vitest-environment node
// The root README is also the npm page (`prepack` copies it into the package), so it must stand alone there.
// Since Phase 8 it has react-gridwise's (and angular-gridwise's) structure: the same header block and sections in the
// same order; the Svelte-only parts (what is coming, known limits, from React to Svelte, the other packages) are
// subsections of the closest section.
import { existsSync, readFileSync } from 'node:fs';
import { COMING_SOON, type ComingSoonEntry } from '../../src/core/comingSoon';

const readme = readFileSync(new URL('../../../../README.md', import.meta.url), 'utf8');
/** Whether a section names the entry: the full name in backticks; a ref method may be written called (`openShortcuts()`). */
const names = (text: string, { kind, name }: ComingSoonEntry) =>
  new RegExp(`\`${name.replace(/\./g, '\\.')}${kind === 'ref' ? '(\\(\\))?' : ''}\``).test(text);

/** A section's own text: from its `##` or `###` heading to the next heading of either level. */
const section = (title: string) => {
  const match = new RegExp(`\n#{2,3} ${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\n`).exec(readme);
  expect(match, `section "${title}"`).not.toBeNull();
  const start = match!.index;
  const next = readme.slice(start + match![0].length).search(/\n#{2,3} /);
  return readme.slice(start, next === -1 ? undefined : start + match![0].length + next);
};
const intro = () => readme.slice(0, readme.indexOf('\n## '));
const headings = (level: 2 | 3) => [...readme.matchAll(new RegExp(`^${'#'.repeat(level)} (.+)$`, 'gm'))].map((m) => m[1]!);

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

  it('lists every unfinished name under "Coming soon", and none under "Features"', () => {
    const soon = section('Coming soon');
    const now = section('Features');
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
    expect(section('Features')).toContain('Hotkeys');
  });

  it('gives no finished name as an example of the coming-soon warning', () => {
    // The status note once quoted `openShortcuts`' warning; the shortcuts dialog has landed.
    for (const name of ['openShortcuts', 'toolbarControls.shortcuts', 'hotkeys.bindings.help']) expect(intro(), name).not.toContain(name);
  });

  it('lists the shortcuts dialog as a feature', () => {
    const now = section('Features');
    for (const name of ['`toolbarControls.shortcuts`', '`openShortcuts()`', '`Shift+/`']) expect(now).toContain(name);
  });

  it('lists the theme provider, the locale and right-to-left layouts as features (Step C group 15)', () => {
    const now = section('Features');
    expect(now).toContain('`DataGridThemeProvider`');
    expect(now).toContain('`locale`');
    expect(now).toContain('`dir="rtl"`');
    expect(section('Coming soon')).not.toContain('DataGridThemeProvider');
    expect(section('Known limits')).not.toContain("Arrow keys in right-to-left layouts aren't verified yet");
  });

  it('lists bind:config as a feature, and nothing as coming soon (Q1)', () => {
    expect(section('Features')).toContain('`bind:config`');
    const soon = section('Coming soon');
    expect(soon).not.toContain('bind:config');
    expect(soon.match(/^- /gm)).toBeNull();
    // The intro no longer promises features that are still coming.
    expect(intro()).not.toMatch(/still coming|not in it yet/);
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
    expect(intro()).not.toMatch(/early release/i);
    expect(intro()).not.toContain('not every detail of the parity is tested');
    expect(intro()).toContain('https://github.com/normanaranez/svelte-gridwise/blob/master/docs/FEATURE_PARITY.md');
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
    // Every feature is implemented (the unfinished list is empty), but not every parity row is tested yet.
    expect(intro()).not.toContain('Every feature of `@gridwise/react` is in this release;');
    expect(section('Known limits')).toContain('https://github.com/normanaranez/svelte-gridwise/blob/master/docs/FEATURE_PARITY.md');
  });

  it('has react-gridwise\'s sections, in its order (Phase 8)', () => {
    // React's README at aed373c (CI has no React checkout); angular-gridwise's has the same.
    expect(headings(2)).toEqual([
      'Features',
      'How it compares',
      'What it looks like',
      'Install',
      'Quick start',
      'Theming',
      'Documentation',
      'Developing this project',
      'Contributing',
      'Support this project',
      'License',
    ]);
    // React's subsections, in order, with the Svelte-only ones in their closest section.
    expect(headings(3)).toEqual([
      'A quick tour',
      'Coming soon',
      'Server-side infinite loading',
      'Imperative API',
      'From React to Svelte',
      'Known limits',
      'Other GridWise packages',
      'Layout',
      'Scripts',
    ]);
    expect(readme.indexOf('\n### A quick tour\n')).toBeLessThan(readme.indexOf('\n## Features\n'));
    expect(readme.indexOf('\n### Coming soon\n')).toBeGreaterThan(readme.indexOf('\n## Features\n'));
    expect(readme.indexOf('\n### Coming soon\n')).toBeLessThan(readme.indexOf('\n## How it compares\n'));
    for (const sub of ['From React to Svelte', 'Known limits', 'Other GridWise packages']) {
      expect(readme.indexOf(`\n### ${sub}\n`), sub).toBeGreaterThan(readme.indexOf('\n## Documentation\n'));
      expect(readme.indexOf(`\n### ${sub}\n`), sub).toBeLessThan(readme.indexOf('\n## Developing this project\n'));
    }
  });

  it('opens with React\'s header block: the logo, the title, the badges and the docs link, pointed at this package', () => {
    const head = intro();
    expect(head.startsWith('<p align="center">')).toBe(true);
    expect(head).toContain('https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/apps/docs/static/logo_with_name.png');
    expect(head).toContain('https://raw.githubusercontent.com/normanaranez/svelte-gridwise/master/apps/docs/static/logo_with_name_dark.png');
    expect(head).toContain('\n# @gridwise/svelte\n');
    for (const badge of [
      '[![npm version](https://img.shields.io/npm/v/@gridwise/svelte)](https://www.npmjs.com/package/@gridwise/svelte)',
      '[![license: MIT](https://img.shields.io/npm/l/@gridwise/svelte)](https://github.com/normanaranez/svelte-gridwise/blob/master/LICENSE)',
      '[![docs](https://img.shields.io/badge/docs-live%20demo-3355ff)](https://normanaranez.github.io/svelte-gridwise/)',
      '(https://github.com/sponsors/normanaranez)',
      '(https://buymeacoffee.com/normanaranez)',
    ]) {
      expect(head, badge).toContain(badge);
    }
    expect(head).toContain('**Documentation and live demos: <https://normanaranez.github.io/svelte-gridwise/>**');
    // The family sentence names every other GridWise package.
    for (const pkg of ['react', 'vue', 'angular']) expect(head, pkg).toContain(`[\`@gridwise/${pkg}\`](https://github.com/normanaranez/${pkg}-gridwise)`);
  });

  it('shows only this repo\'s own pictures, each of which exists', () => {
    const images = [...readme.matchAll(/(?:src|srcset)="(https:\/\/raw\.githubusercontent\.com\/[^"]+)"/g)].map((m) => m[1]!);
    expect(images.length).toBeGreaterThanOrEqual(15); // the logo pair, six picture pairs, the coffee QR code
    for (const url of images) {
      expect(url, url).toMatch(/^https:\/\/raw\.githubusercontent\.com\/normanaranez\/svelte-gridwise\/master\//);
      const path = url.replace(/^https:\/\/raw\.githubusercontent\.com\/normanaranez\/svelte-gridwise\/master\//, '');
      expect(existsSync(new URL(`../../../../${path}`, import.meta.url)), path).toBe(true);
    }
    // Light and dark pictures come in pairs.
    for (const name of ['live', 'tour', 'compare', 'team', 'ledger', 'tree']) {
      expect(readme, name).toContain(`.github/assets/${name}-light.png`);
      expect(readme, name).toContain(`.github/assets/${name}-dark.png`);
    }
  });

  it('marks every Svelte code block, so test:pack type-checks it against the packed package', () => {
    const blocks = [...readme.matchAll(/(<!-- readme-(?:example|check):[\w-]+ -->\n)?```svelte\n/g)];
    expect(blocks.length).toBeGreaterThanOrEqual(5);
    for (const b of blocks) expect(b[1], b[0]).toBeDefined();
  });
});
