// @vitest-environment node
// The root README is also the npm page (`prepack` copies it into the package), so it must stand alone there.
// It has react-gridwise's (and angular-gridwise's) structure: the same header block and exactly the same headings in the
// same order (D53, D54). What used to be Svelte-only subsections lives on the docs site now: the React-to-Svelte table on
// Getting Started, the differences from React and what is still coming on Versioning & Upgrading, and the
// browser-test coverage in CONTRIBUTING.md.
import { existsSync, readFileSync } from 'node:fs';
import { COMING_SOON, type ComingSoonEntry } from '../../src/core/comingSoon';

const read = (path: string) => readFileSync(new URL(`../../../../${path}`, import.meta.url), 'utf8');
const readme = read('README.md');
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
/** Every heading, `#` to `###`, outside fenced code (`# or` in the install block is a shell comment). */
const allHeadings = () => readme.replace(/^```[\s\S]*?^```/gm, '').match(/^#{1,3} .+$/gm) ?? [];
/** A `##` section of a markdown file other than the README, up to the next `##` heading. */
const sectionOf = (text: string, title: string) => {
  const start = text.indexOf(`\n## ${title}\n`);
  expect(start, `section "${title}"`).not.toBe(-1);
  const next = text.indexOf('\n## ', start + 1);
  return text.slice(start, next === -1 ? undefined : next);
};
const versioning = () => read('apps/docs/src/routes/versioning/+page.svx');
const browserCoverage = () => {
  const testing = sectionOf(read('CONTRIBUTING.md'), 'Testing');
  const start = testing.indexOf('**What the browser tests cover.**');
  expect(start, 'CONTRIBUTING.md: what the browser tests cover').not.toBe(-1);
  return testing.slice(start, testing.indexOf('\n- ', start));
};

describe('README', () => {
  it('uses only absolute links, which also work on npm', () => {
    const targets = [...readme.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]!);
    expect(targets.length).toBeGreaterThan(0);
    for (const t of targets) expect(t, t).toMatch(/^(https:\/\/|mailto:|#)/);
    // In-page anchors point at headings that exist.
    for (const t of targets.filter((x) => x.startsWith('#'))) {
      const slugs = [...readme.matchAll(/^#{2,3} (.+)$/gm)].map((m) => m[1]!.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-'));
      expect(slugs, t).toContain(t.slice(1));
    }
  });

  it('advertises no unfinished name: the README has no coming-soon list, as React\'s has none (D54)', () => {
    // What is still coming is listed on the docs site's Versioning page (featureStatus.test.ts ties it to the list).
    for (const entry of COMING_SOON) expect(names(readme, entry), entry.name).toBe(false);
    expect(readme).not.toMatch(/coming soon/i);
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

  it('lists the keyboard and accessibility pass as done', () => {
    expect(readme).not.toContain("Keyboard navigation and accessibility aren't finished");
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
    expect(readme).not.toContain("Arrow keys in right-to-left layouts aren't verified yet");
  });

  it('lists bind:config as a feature (Q1)', () => {
    expect(section('Features')).toContain('`bind:config`');
    // The intro no longer promises features that are still coming.
    expect(intro()).not.toMatch(/still coming|not in it yet/);
  });

  it('no longer lists what the Phase 6 grid e2e checks as open: column pointer drags, the fill handle, fitColumns refits', () => {
    const limits = browserCoverage();
    expect(limits).not.toContain('`fitColumns` refitting when the grid resizes');
    expect(limits).not.toMatch(/dragging columns[^.]*with the keyboard only/);
    expect(limits).not.toMatch(/the fill handle with\s+simulated pointer events/);
  });

  it('no longer lists what the Phase 6 feature e2e checks as open: chip and row pointer drags, sticky scroll padding', () => {
    const limits = browserCoverage();
    expect(limits).not.toMatch(/Pointer dragging of group-panel chips/);
    expect(limits).not.toMatch(/row drag with simulated pointer/);
    expect(limits).not.toContain('the scroll padding under sticky rows');
  });

  it('heads the browser-test coverage by what is tested, not "few browser tests" (Phase 6 ported every React e2e spec)', () => {
    const limits = browserCoverage();
    expect(limits).toContain('jsdom');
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
    expect(sectionOf(versioning(), 'Differences from React')).not.toMatch(/parity checks are still open/);
  });

  it('names what still differs from React on the Versioning page: dragged items do not slide aside (D51)', () => {
    const differences = sectionOf(versioning(), 'Differences from React');
    expect(differences).toMatch(/\*\*Dragged items don't slide aside\.\*\*/);
    expect(differences).toContain('https://github.com/normanaranez/svelte-gridwise/blob/master/docs/DECISIONS.md');
    // The README links the page rather than repeating the list.
    expect(intro()).toContain('https://normanaranez.github.io/svelte-gridwise/versioning');
  });

  it('names the parity checks still open while docs/FEATURE_PARITY.md has library rows not done', () => {
    const parity = readFileSync(new URL('../../../../docs/FEATURE_PARITY.md', import.meta.url), 'utf8');
    // Sections 1–7 are the library itself (exports, API, locale, styling, hotkeys, behaviours).
    const library = parity.slice(parity.indexOf('\n## 1. '), parity.indexOf('\n## 8. '));
    const open = library.split('\n').filter((l) => l.startsWith('|') && /☐|◐/.test(l));
    if (open.length === 0) return;
    // Every feature is implemented (the unfinished list is empty), but not every parity row is tested yet.
    expect(intro()).not.toContain('Every feature of `@gridwise/react` is in this release;');
    expect(sectionOf(versioning(), 'Differences from React')).toContain('https://github.com/normanaranez/svelte-gridwise/blob/master/docs/FEATURE_PARITY.md');
  });

  it('has exactly react-gridwise\'s headings, in its order, and nothing more (D54)', () => {
    // React's README at aed373c (CI has no React checkout); angular-gridwise's has the same.
    expect(allHeadings()).toEqual([
      '# @gridwise/svelte',
      '### A quick tour',
      '## Features',
      '## How it compares',
      '## What it looks like',
      '## Install',
      '## Quick start',
      '### Server-side infinite loading',
      '### Imperative API',
      '## Theming',
      '## Documentation',
      '## Developing this project',
      '### Layout',
      '### Scripts',
      '## Contributing',
      '## Priority support and custom features',
      '## Support this project',
      '## License',
    ]);
  });

  it('keeps the React-to-Svelte table on the Versioning page, with the note on where to import renderSnippet', () => {
    const page = sectionOf(read('apps/docs/src/routes/versioning/+page.svx'), 'Coming from React');
    for (const row of [
      '| `@gridwise/react` | `@gridwise/svelte` |',
      '`<DataGrid bind:this={grid} />`',
      '`bind:config`',
      '`cell: (c) => renderSnippet(bold, c.getValue())`',
      '`emptyState={nothing}`',
      '`renderDetail={detail}`',
      '`createDataGrid(() => options)`',
      '`@gridwise/svelte/svelte-query`',
    ]) {
      expect(page, row).toContain(row);
    }
    expect(page).toMatch(/`renderSnippet`, `renderComponent` and `FlexRender` are exported by `@gridwise\/svelte`/);
  });

  it('names the other GridWise packages in its family sentence, as angular-gridwise\'s does, not in a table', () => {
    expect(intro()).toMatch(/It is the Svelte member of the GridWise family, next to/);
    expect(readme).not.toContain('| Package | For | Docs |');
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

describe('1.0.0 (Phase 9, D55)', () => {
  /** Wording that only held on 0.x. */
  const preStable = /on `?0\.x|`0\.y`|until 1\.0|before 1\.0\.0|early release|breaking changes are (also )?(released as )?`minor`/i;

  it('says the API is stable in the README status note, as React and Angular do', () => {
    const status = intro().slice(intro().indexOf('> **Status:**'));
    expect(status).toMatch(/^> \*\*Status:\*\* stable\./);
    expect(status).toContain('only a major release breaks the API');
    expect(status).not.toMatch(preStable);
    // The npm copy is the same file (prepack); when it exists locally it must not lag behind.
    const npmCopy = new URL('../../README.md', import.meta.url);
    if (existsSync(npmCopy)) expect(readFileSync(npmCopy, 'utf8')).toBe(readme);
  });

  it('releases 1.0.0 with a major changeset that says nothing breaks from 0.3.2', () => {
    // The Version Packages PR consumes the changeset into the CHANGELOG, so check whichever holds it.
    const pending = '.changeset/release-1-0-0.md';
    const isPending = existsSync(new URL(`../../../../${pending}`, import.meta.url));
    const entry = isPending
      ? read(pending)
      : read('packages/datagrid/CHANGELOG.md').split(/^## /m).find((s) => s.startsWith('1.0.0\n'));
    if (isPending) {
      expect(entry).toMatch(/^---\n'@gridwise\/svelte': major\n---\n/);
    } else {
      expect(entry).toContain('### Major Changes');
    }
    expect(entry).toContain('No breaking changes from 0.3.2');
    expect(entry).toContain('@deprecated');
  });

  it('drops the 0.x wording from the contributor and security docs', () => {
    for (const file of ['SECURITY.md', 'CONTRIBUTING.md', '.changeset/README.md']) expect(read(file), file).not.toMatch(preStable);
    expect(read('SECURITY.md')).toContain('| Latest `1.x` minor  | Yes       |');
    expect(read('CONTRIBUTING.md')).toContain('`major` for breaking changes');
  });
});
