// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));

describe('package manifest', () => {
  it('is publishable from 0.1.0: not private, versioned by Changesets (D18)', () => {
    expect(pkg.private).toBeUndefined();
    expect(pkg.name).toBe('@gridwise/svelte');
    // Changesets owns the version: the first release changeset takes it from 0.0.0 to 0.1.0.
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('a hand publish is public and ships a fresh build', () => {
    // A scoped package publishes as restricted by default, which fails on npm's free plan; `changeset publish` passes
    // `access` from .changeset/config.json, a plain `npm publish` reads publishConfig.
    expect(pkg.publishConfig).toEqual({ access: 'public' });
    // `files` ships the git-ignored dist/: build it right before publishing, whichever command publishes.
    expect(pkg.scripts.prepublishOnly).toBe('pnpm run build');
  });

  it('exports each entry with types, svelte and default conditions', () => {
    // @sveltejs/package 4 writes runtime files to dist/src and declarations to dist/types.
    const entry = (base: string) => ({
      types: `./dist/types/${base}.d.ts`,
      svelte: `./dist/src/${base}.js`,
      default: `./dist/src/${base}.js`,
    });
    expect(pkg.exports).toEqual({
      '.': entry('index'),
      './headless': entry('headless'),
      './svelte-query': entry('svelteQuery.svelte'),
      './styles.css': './dist/styles.css',
      './package.json': './package.json',
    });
    expect(Object.keys(pkg.exports['.'])[0]).toBe('types');
  });

  it('is ESM with css as the only side effect', () => {
    expect(pkg.type).toBe('module');
    expect(pkg.sideEffects).toEqual(['**/*.css']);
    expect(pkg.files).toEqual(['dist', 'LICENSE', 'README.md']);
  });

  it('peers on svelte ^5.56.0 and optionally on svelte-query', () => {
    expect(pkg.peerDependencies).toEqual({ svelte: '^5.56.0', '@tanstack/svelte-query': '>=6.0.0' });
    expect(pkg.peerDependenciesMeta).toEqual({ '@tanstack/svelte-query': { optional: true } });
  });

  it('pins every dnd-kit package to the same exact version', () => {
    const dnd = Object.entries(pkg.dependencies as Record<string, string>).filter(([name]) => name.startsWith('@dnd-kit/'));
    expect(dnd.map(([name]) => name).sort()).toEqual([
      '@dnd-kit/abstract',
      '@dnd-kit/collision',
      '@dnd-kit/dom',
      '@dnd-kit/state',
      '@dnd-kit/svelte',
    ]);
    expect(new Set(dnd.map(([, v]) => v))).toEqual(new Set(['0.5.4']));
  });

  it('depends on the official Svelte adapters only', () => {
    expect(Object.keys(pkg.dependencies)).toEqual(
      expect.arrayContaining([
        '@tanstack/svelte-table',
        '@tanstack/svelte-virtual',
        '@tanstack/svelte-pacer',
        '@tanstack/svelte-hotkeys',
        'write-excel-file',
      ]),
    );
    const react = Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies }).filter((d) => /react|vue/.test(d));
    expect(react).toEqual([]);
  });

  it('points at this repo and its docs', () => {
    expect(pkg.repository).toEqual({
      type: 'git',
      url: 'git+https://github.com/normanaranez/svelte-gridwise.git',
      directory: 'packages/datagrid',
    });
    expect(pkg.homepage).toBe('https://normanaranez.github.io/svelte-gridwise/');
    expect(pkg.bugs).toEqual({ url: 'https://github.com/normanaranez/svelte-gridwise/issues' });
  });
});

// Apps compile the shipped `.svelte` files with their own Svelte, so the peer minimum is the oldest compiler that
// accepts our source. Declaration tags (`{const x = $derived(...)}`) need 5.56: 5.55 fails on them (checked by
// compiling dist/src with each release; DECISIONS "Dependencies").
describe('svelte peer minimum', () => {
  it('is at least 5.56 while components use declaration tags', () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const f of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, f.name);
        if (f.isDirectory()) walk(p);
        else if (f.name.endsWith('.svelte')) files.push(p);
      }
    };
    walk(fileURLToPath(new URL('../../src', import.meta.url)));
    const usesDeclarationTags = files.some((f) => /\{const [A-Za-z_$][\w$]* = /.test(readFileSync(f, 'utf8')));
    expect(usesDeclarationTags).toBe(true);
    const [major, minor] = pkg.peerDependencies.svelte.replace(/^\^/, '').split('.').map(Number);
    expect(major === 5 && minor >= 56).toBe(true);
  });
});

