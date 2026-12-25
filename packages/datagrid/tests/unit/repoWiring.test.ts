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
});

describe('the Version Packages PR gets CI', () => {
  // GitHub holds a `pull_request` run that github-actions[bot] triggered at "action required" until someone approves
  // it, so the release workflow starts CI on the version branch itself (a workflow_dispatch the token may start).
  it('CI can be started by hand or by the release workflow', () => {
    expect(read('.github/workflows/ci.yml')).toMatch(/^on:\n(?:  .*\n)*  workflow_dispatch:/m);
  });

  it('the release workflow runs CI on changeset-release/master after it opens or updates the PR', () => {
    const release = read('.github/workflows/release.yml');
    expect(release).toContain('actions: write');
    expect(release).toMatch(/id: changesets\n\s+uses: changesets\/action@v2/);
    // changesets/action v2's outputs are kebab-case (`pr-number`); a misspelt output is just empty, so the step never ran.
    expect(release).toContain("if: steps.changesets.outputs['pr-number'] != ''");
    expect(release).toContain('gh workflow run ci.yml --ref changeset-release/master');
  });
});
