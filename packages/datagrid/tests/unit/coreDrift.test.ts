// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../../../../scripts/check-core-drift.mjs', import.meta.url));

let base: string;
let react: string;
let svelte: string;
let pin: string;

const git = (...args: string[]) => spawnSync('git', ['-C', react, ...args], { encoding: 'utf8' }).stdout.trim();

function put(root: string, path: string, text: string) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

function commitReact() {
  git('add', '-A');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'react');
  return git('rev-parse', 'HEAD');
}

function manifest(files: Record<string, 'same' | 'patch'>, extra: Record<string, unknown> = {}) {
  put(
    svelte,
    'scripts/core-drift.json',
    JSON.stringify({ react: pin.slice(0, 7), substitutions: [['@tanstack/react-table', '@tanstack/svelte-table']], files, ...extra }),
  );
}

function run(...args: string[]) {
  const r = spawnSync(process.execPath, [script, ...args], { env: { ...process.env, REACT_DIR: react, DRIFT_ROOT: svelte }, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'drift-'));
  react = join(base, 'react');
  svelte = join(base, 'svelte');
  put(react, 'packages/datagrid/src/a.ts', "import type { Row } from '@tanstack/react-table';\nexport const a = 1;\n");
  spawnSync('git', ['init', '-q', react]);
  pin = commitReact();
  put(svelte, 'packages/datagrid/src/a.ts', "import type { Row } from '@tanstack/svelte-table';\nexport const a = 1;\n");
});
afterEach(() => rmSync(base, { recursive: true, force: true }));

test('a file identical after the import substitution passes', () => {
  manifest({ 'src/a.ts': 'same' });
  expect(run()).toMatchObject({ code: 0 });
});

test('a changed line in a "same" file fails and names the file', () => {
  manifest({ 'src/a.ts': 'same' });
  put(svelte, 'packages/datagrid/src/a.ts', "import type { Row } from '@tanstack/svelte-table';\nexport const a = 2;\n");
  const r = run();
  expect(r.code).toBe(1);
  expect(r.out).toContain('src/a.ts');
});

test('a "patch" file passes while its recorded patch still describes the difference', () => {
  manifest({ 'src/a.ts': 'patch' });
  put(svelte, 'packages/datagrid/src/a.ts', "import type { Row } from '@tanstack/svelte-table';\nexport const a = 2;\n");
  expect(run('--write')).toMatchObject({ code: 0 });
  expect(run()).toMatchObject({ code: 0 });
});

test('a "patch" file fails once it differs from its recorded patch', () => {
  manifest({ 'src/a.ts': 'patch' });
  put(svelte, 'packages/datagrid/src/a.ts', "import type { Row } from '@tanstack/svelte-table';\nexport const a = 2;\n");
  run('--write');
  put(svelte, 'packages/datagrid/src/a.ts', "import type { Row } from '@tanstack/svelte-table';\nexport const a = 3;\n");
  const r = run();
  expect(r.code).toBe(1);
  expect(r.out).toContain('src/a.ts');
});

test('a file missing from React fails', () => {
  manifest({ 'src/a.ts': 'same', 'src/gone.ts': 'same' });
  put(svelte, 'packages/datagrid/src/gone.ts', 'export {};\n');
  const r = run();
  expect(r.code).toBe(1);
  expect(r.out).toContain('src/gone.ts');
});

test('React is read at the pinned commit, not from its working tree', () => {
  manifest({ 'src/a.ts': 'same' });
  put(react, 'packages/datagrid/src/a.ts', 'uncommitted edit\n');
  expect(run()).toMatchObject({ code: 0 });
  // A later commit doesn't move the comparison either.
  commitReact();
  expect(run()).toMatchObject({ code: 0 });
});

test('a pin that is not a commit of the React checkout fails and names it', () => {
  manifest({ 'src/a.ts': 'same' }, { react: 'abc1234' });
  const r = run();
  expect(r.code).toBe(1);
  expect(r.out).toContain('abc1234');
});

test('an empty or short pin fails', () => {
  manifest({ 'src/a.ts': 'same' }, { react: '' });
  expect(run().code).toBe(1);
  manifest({ 'src/a.ts': 'same' }, { react: pin.slice(0, 3) });
  expect(run().code).toBe(1);
});

test('a file that also exists in React but is not in the manifest fails', () => {
  put(react, 'packages/datagrid/tests/b.test.ts', 'test\n');
  pin = commitReact();
  put(svelte, 'packages/datagrid/tests/b.test.ts', 'test\n');
  manifest({ 'src/a.ts': 'same' });
  const r = run();
  expect(r.code).toBe(1);
  expect(r.out).toContain('tests/b.test.ts');
  manifest({ 'src/a.ts': 'same' }, { exempt: { 'tests/b.test.ts': 'rewritten for Svelte' } });
  expect(run().code).toBe(0);
});

test('a recorded patch with no "patch" entry fails as stale', () => {
  manifest({ 'src/a.ts': 'patch' });
  put(svelte, 'packages/datagrid/src/a.ts', "import type { Row } from '@tanstack/svelte-table';\nexport const a = 2;\n");
  run('--write');
  put(svelte, 'packages/datagrid/src/a.ts', "import type { Row } from '@tanstack/svelte-table';\nexport const a = 1;\n");
  manifest({ 'src/a.ts': 'same' });
  const r = run();
  expect(r.code).toBe(1);
  expect(r.out).toContain('stale');
});

test('the user git config cannot change the comparison (external diff tool)', () => {
  manifest({ 'src/a.ts': 'same' });
  put(svelte, 'packages/datagrid/src/a.ts', "import type { Row } from '@tanstack/svelte-table';\nexport const a = 2;\n");
  const r = spawnSync(process.execPath, [script], {
    env: {
      ...process.env,
      REACT_DIR: react,
      DRIFT_ROOT: svelte,
      GIT_CONFIG_COUNT: '1',
      GIT_CONFIG_KEY_0: 'diff.external',
      GIT_CONFIG_VALUE_0: 'true',
    },
    encoding: 'utf8',
  });
  expect(r.status).toBe(1);
});

// The markup recording (scripts/markup-parity.mjs): React's class tokens and data attributes by source file,
// re-extracted from React at the pin.
describe('the markup recording', () => {
  const component = 'export const Chip = () => <span data-dg-chip="" className="dg-chip flex text-dg-muted">x</span>;\n';
  beforeEach(() => {
    put(react, 'packages/datagrid/src/features/chip/Chip.tsx', component);
    pin = commitReact();
    manifest({ 'src/a.ts': 'same' }, { markup: 'scripts/react-markup.json' });
  });
  const recorded = () => JSON.parse(readFileSync(join(svelte, 'scripts/react-markup.json'), 'utf8'));

  test('--write records React\'s class tokens and data attributes by file, at the pin', () => {
    expect(run('--write').code).toBe(0);
    expect(recorded()).toEqual({
      react: pin.slice(0, 7),
      files: {
        'features/chip/Chip.tsx': { classes: ['dg-chip', 'flex', 'text-dg-muted'], data: ['data-dg-chip'] },
      },
    });
    expect(run().code).toBe(0);
  });

  test('a missing recording fails', () => {
    const r = run();
    expect(r.code).toBe(1);
    expect(r.out).toContain('scripts/react-markup.json: missing');
  });

  test('a recording React no longer matches fails and names the file and the tokens', () => {
    run('--write');
    put(react, 'packages/datagrid/src/features/chip/Chip.tsx', component.replace('text-dg-muted', 'text-dg-accent'));
    git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qam', 'restyle');
    pin = git('rev-parse', 'HEAD');
    manifest({ 'src/a.ts': 'same' }, { markup: 'scripts/react-markup.json' });
    put(svelte, 'scripts/react-markup.json', JSON.stringify({ ...recorded(), react: pin.slice(0, 7) }, null, 2) + '\n');
    const out = run();
    expect(out.code).toBe(1);
    expect(out.out).toContain('features/chip/Chip.tsx classes: React has ["text-dg-accent"], the recording ["text-dg-muted"]');
  });

  test('a token React moves to a sibling file in the same folder is a difference', () => {
    put(react, 'packages/datagrid/src/features/chip/Badge.tsx', 'export const Badge = () => <span className="flex">b</span>;\n');
    pin = commitReact();
    manifest({ 'src/a.ts': 'same' }, { markup: 'scripts/react-markup.json' });
    run('--write');
    put(react, 'packages/datagrid/src/features/chip/Chip.tsx', component.replace(' flex', ''));
    put(react, 'packages/datagrid/src/features/chip/Badge.tsx', 'export const Badge = () => <span className="flex text-dg-muted">b</span>;\n');
    pin = commitReact();
    manifest({ 'src/a.ts': 'same' }, { markup: 'scripts/react-markup.json' });
    put(svelte, 'scripts/react-markup.json', JSON.stringify({ ...recorded(), react: pin.slice(0, 7) }, null, 2) + '\n');
    const out = run();
    expect(out.code).toBe(1);
    expect(out.out).toContain('features/chip/Chip.tsx classes: React has [], the recording ["flex"]');
    expect(out.out).toContain('features/chip/Badge.tsx classes: React has ["text-dg-muted"], the recording []');
  });
});
