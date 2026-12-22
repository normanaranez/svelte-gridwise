// @vitest-environment node
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));

describe('package manifest', () => {
  it('stays unpublishable until a release is asked for (D18)', () => {
    expect(pkg.private).toBe(true);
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

  it('peers on svelte ^5.40.0 and optionally on svelte-query', () => {
    expect(pkg.peerDependencies).toEqual({ svelte: '^5.40.0', '@tanstack/svelte-query': '>=6.0.0' });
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
