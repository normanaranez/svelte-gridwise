// @vitest-environment node
// The root README is also the npm page (`prepack` copies it into the package), so it must stand alone there.
import { readFileSync } from 'node:fs';
import { COMING_SOON } from '../../src/core/comingSoon';

const readme = readFileSync(new URL('../../../../README.md', import.meta.url), 'utf8');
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
    for (const { kind, name } of COMING_SOON) {
      // The full name in backticks; a ref method may be written called (`openShortcuts()`).
      const written = new RegExp(`\`${name.replace(/\./g, '\\.')}${kind === 'ref' ? '(\\(\\))?' : ''}\``);
      expect(soon, name).toMatch(written);
      expect(now, name).not.toMatch(written);
    }
  });

  it('states the Svelte peer minimum the package declares', () => {
    const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
    const min = (pkg.peerDependencies.svelte as string).replace(/^\^/, '').split('.').slice(0, 2).join('.');
    expect(section('Install')).toContain(`Svelte ${min} or newer`);
  });

  it('says plainly that keyboard navigation is not finished while the shortcuts dialog is coming', () => {
    expect(COMING_SOON.some((e) => e.name === 'openShortcuts')).toBe(true);
    expect(section('Known limits')).toContain("Keyboard navigation and accessibility aren't finished");
  });
});
