// @vitest-environment node
// The release and issue wiring around the package, as react-gridwise has it: budgets, the bench, and the
// reproduction template that the bug template, the needs-repro workflow and CONTRIBUTING send reporters to.
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../../../../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const json = (path: string) => JSON.parse(read(path));
const stackblitz = 'https://stackblitz.com/github/normanaranez/svelte-gridwise/tree/master/examples/repro-template';

describe('size budgets', () => {
  it('every bundle has a real limit; only the runtime-dependency line is measurement-only (D19)', () => {
    const limits = json('packages/datagrid/.size-limit.json') as { name: string; limit: string }[];
    for (const { name, limit } of limits) {
      if (name.includes('measurement only')) continue;
      expect(parseFloat(limit), name).toBeLessThan(200);
    }
    expect(limits.filter((l) => l.name.includes('measurement only'))).toHaveLength(1);
  });
});

describe('bench', () => {
  it('runs bench/run.ts, and CI runs it after the size check, as React', () => {
    expect(json('packages/datagrid/package.json').scripts.bench).toBe('tsx bench/run.ts');
    expect(existsSync(new URL('packages/datagrid/bench/run.ts', root))).toBe(true);
    const ci = read('.github/workflows/ci.yml');
    expect(ci).toContain('- run: pnpm --filter @gridwise/svelte bench');
    expect(ci.indexOf('@gridwise/svelte bench')).toBeGreaterThan(ci.indexOf('@gridwise/svelte size'));
  });
});

describe('repro template', () => {
  const pkg = () => json('examples/repro-template/package.json');

  it('is a private workspace app on the local library, never published or versioned', () => {
    // `changeset publish` publishes every non-private package not yet on npm.
    expect(pkg().name).toBe('repro-template');
    expect(pkg().private).toBe(true);
    expect(pkg().dependencies['@gridwise/svelte']).toBe('workspace:*');
    expect(json('.changeset/config.json').ignore).toEqual(expect.arrayContaining(['docs', 'repro-template']));
    expect(read('pnpm-workspace.yaml')).toMatch(/^\s*- examples\/\*$/m);
  });

  it('renders a DataGrid with the styles imported', () => {
    expect(read('examples/repro-template/src/App.svelte')).toMatch(/import \{ DataGrid[^}]*\} from '@gridwise\/svelte'/);
    expect(read('examples/repro-template/src/main.ts')).toContain("import '@gridwise/svelte/styles.css'");
  });

  it('is type-checked in CI after the library is built', () => {
    const ci = read('.github/workflows/ci.yml');
    expect(ci).toContain('- run: pnpm --filter repro-template check');
    expect(ci.indexOf('repro-template check')).toBeGreaterThan(ci.indexOf('- run: pnpm build'));
    expect(pkg().scripts.check).toMatch(/^svelte-check/);
  });

  it('is where the bug template, the needs-repro comment and CONTRIBUTING send reporters', () => {
    expect(read('.github/ISSUE_TEMPLATE/bug_report.yml')).toContain(stackblitz);
    expect(read('.github/workflows/needs-repro.yml')).toContain(
      'https://stackblitz.com/github/${owner}/${repo}/tree/master/examples/repro-template',
    );
    expect(read('CONTRIBUTING.md')).toContain('[`examples/repro-template`](examples/repro-template)');
    expect(read('examples/repro-template/README.md')).toContain(stackblitz);
  });

  it('every link to StackBlitz says to swap `workspace:*` for a published version, or the install fails there', () => {
    // `workspace:*` keeps the template on the local build in CI (React's and Vue's templates do the same), and only
    // resolves inside this monorepo, so each place that sends a reporter to StackBlitz carries the step.
    // (`\\?`: the workflow's comment is a JS template literal, its backticks escaped.)
    const swap = /replace \\?`"workspace:\*"\\?` for \\?`@gridwise\/svelte\\?` with the version you use/i;
    expect(read('.github/ISSUE_TEMPLATE/bug_report.yml')).toMatch(swap);
    expect(read('.github/workflows/needs-repro.yml')).toMatch(swap);
    expect(read('examples/repro-template/README.md')).toMatch(swap);
  });
});

describe('the release workflow is react-gridwise\'s and vue-gridwise\'s', () => {
  // As React and Vue (user, 2026-12-25): the repo doesn't let Actions open PRs, so the Version Packages PR is opened from
  // the owner's account and its CI runs as any PR's does; the workflow never starts CI itself (D18).
  it('has React\'s permissions and steps, and starts no CI of its own', () => {
    const release = read('.github/workflows/release.yml');
    expect((release.match(/^permissions:\n((?:  .*\n)+)/m)?.[1] ?? '').split('\n').filter(Boolean).map((l) => l.trim().split(':')[0])).toEqual([
      'contents',
      'pull-requests',
      'id-token',
    ]);
    expect(release).toContain('uses: changesets/action@v2');
    expect(release).not.toContain('gh workflow run');
    expect(read('.github/workflows/ci.yml')).not.toContain('workflow_dispatch');
  });
});

describe('framework switcher patches for the sibling docs sites (rule 9: they go to the owner as text)', () => {
  const svelte = "{ id: 'svelte', name: 'Svelte', pkg: '@gridwise/svelte', docs: 'https://normanaranez.github.io/svelte-gridwise/', repo: 'https://github.com/normanaranez/svelte-gridwise' }";
  it.each(['react', 'vue', 'angular'])('the %s-gridwise patch adds Svelte to that site\'s FRAMEWORKS with repo-relative paths', (name) => {
    const patch = read(`docs/framework-switcher-patches/${name}-gridwise.patch`);
    expect(patch).toContain(`+  ${svelte},`);
    expect(patch).toMatch(/'svelte'/);
    for (const line of patch.split('\n').filter((l) => /^(---|\+\+\+) /.test(l))) {
      expect(line, 'git apply needs a/ and b/ paths relative to the repo root').toMatch(/^(---|\+\+\+) [ab]\/[\w.]/);
    }
  });
});
