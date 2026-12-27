// Phase 9 (D55): from 1.0.0 the docs site says what React's and Angular's say after their 1.0, and no page still
// describes the package as 0.x.
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const versioning = read('routes/versioning/+page.svx');
/** Wording that only held on 0.x. */
const preStable = /is on 0\.x|until 1\.0|from 1\.0\.0, only|early release|first Svelte release/i;
const headings = (text: string) => text.match(/^## .+$/gm) ?? [];

describe('1.0.0 on the docs site', () => {
  it('opens Versioning & Upgrading with React\'s post-1.0 promise', () => {
    expect(versioning).toContain('Since 1.0, only a major release (1.x → 2.0) breaks anything: a minor release adds features and a patch release fixes bugs.');
    expect(versioning).not.toMatch(preStable);
  });

  it('keeps React\'s sections in its order, plus the Svelte-only ones', () => {
    expect(headings(versioning)).toEqual([
      '## What counts as the public API',
      '## Saved configs',
      '## Deprecations',
      '## Upgrading to 1.0',
      '## Coming from React',
      '## Differences from React',
      '## Features still coming',
    ]);
  });

  it('keeps renamed names working until the next major, as React promises from 1.0', () => {
    const start = versioning.indexOf('\n## Deprecations\n');
    const deprecations = versioning.slice(start, versioning.indexOf('\n## ', start + 1));
    expect(deprecations).toContain('From 1.0, a renamed prop or value keeps working, marked `@deprecated` so your editor strikes it through, until the next major release.');
  });

  it('says on the changelog page what minor and patch releases do since 1.0', () => {
    const changelog = read('routes/changelog/+page.svx');
    expect(changelog).toContain('Since 1.0, minor releases only add features and patch releases only fix bugs.');
    expect(changelog).not.toMatch(preStable);
  });

  it('points the landing badge at the 1.0 changelog, as Vue\'s did at its 1.0', () => {
    const hero = read('components/landing/Hero.svelte');
    expect(hero).toContain("href={href('changelog')}");
    expect(hero).toMatch(/1\.0 is stable/);
    expect(hero).not.toMatch(preStable);
  });
});
