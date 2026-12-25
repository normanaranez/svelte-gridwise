// Spike S7: the packed package works in brand-new apps. Packs the built library, installs the tarball into a fresh
// Vite + Svelte app and a fresh SvelteKit app, type-checks them with skipLibCheck: false (so the shipped .d.ts files
// are checked too), builds them, and checks the rendered output. Run after `pnpm build`: `pnpm test:pack`.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgDir = fileURLToPath(new URL('..', import.meta.url));
const fixtures = fileURLToPath(new URL('../tests/pack/', import.meta.url));
const root = mkdtempSync(join(tmpdir(), 'gridwise-pack-'));
const keep = process.argv.includes('--keep');
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });

const versions = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8')).devDependencies;
const docs = JSON.parse(readFileSync(join(pkgDir, '../../apps/docs/package.json'), 'utf8')).devDependencies;

try {
  run('pnpm', ['pack', '--pack-destination', root], pkgDir);
  const tarball = join(root, readdirSync(root).find((f) => f.endsWith('.tgz')));
  // The README is the npm page: each block marked `<!-- readme-example:NAME -->` must type-check, build and prerender
  // as a page of the SvelteKit app, so the quick start shown to users really runs. A block marked
  // `<!-- readme-check:NAME -->` needs something a page can't give it alone (the Svelte Query client above it), so it
  // is only type-checked, as a component in `src/lib`.
  const readme = readFileSync(join(pkgDir, '../../README.md'), 'utf8');
  const examples = [...readme.matchAll(/<!-- readme-example:([\w-]+) -->\n```svelte\n([\s\S]*?)\n```/g)];
  assert.deepEqual(examples.map((m) => m[1]), ['quick-start', 'infinite', 'ref', 'theming'], 'README examples');
  const checks = [...readme.matchAll(/<!-- readme-check:([\w-]+) -->\n```svelte\n([\s\S]*?)\n```/g)];
  assert.deepEqual(checks.map((m) => m[1]), ['svelte-query'], 'README type-checked blocks');

  for (const app of ['vite-app', 'kit-app']) {
    const dir = join(root, app);
    cpSync(join(fixtures, app), dir, { recursive: true });
    const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    manifest.dependencies['@gridwise/svelte'] = `file:${tarball}`;
    for (const deps of [manifest.dependencies, manifest.devDependencies]) {
      for (const name of Object.keys(deps)) if (deps[name] === 'workspace') deps[name] = versions[name] ?? docs[name];
    }
    writeFileSync(join(dir, 'package.json'), JSON.stringify(manifest, null, 2));
    // A standalone install, outside this workspace.
    writeFileSync(join(dir, 'pnpm-workspace.yaml'), 'packages: []\nallowBuilds:\n  esbuild: true\n');
    console.log(`[${app}] install`);
    run('pnpm', ['install', '--ignore-workspace'], dir);
    if (app === 'kit-app') {
      for (const [, name, code] of examples) {
        mkdirSync(join(dir, `src/routes/readme-${name}`), { recursive: true });
        writeFileSync(join(dir, `src/routes/readme-${name}/+page.svelte`), `${code}\n`);
      }
      mkdirSync(join(dir, 'src/lib'), { recursive: true });
      for (const [, name, code] of checks) writeFileSync(join(dir, `src/lib/readme-${name}.svelte`), `${code}\n`);
      run('pnpm', ['exec', 'svelte-kit', 'sync'], dir);
    }
    console.log(`[${app}] svelte-check (skipLibCheck: false)`);
    run('pnpm', ['exec', 'svelte-check', '--fail-on-warnings'], dir);
    console.log(`[${app}] build`);
    run('pnpm', ['exec', 'vite', 'build'], dir);
  }

  // Vite app: the grid and its column headers are in the bundle, and the CSS entry resolved.
  const viteOut = join(root, 'vite-app/dist');
  const js = readdirSync(join(viteOut, 'assets')).filter((f) => f.endsWith('.js'));
  assert.ok(js.some((f) => readFileSync(join(viteOut, 'assets', f), 'utf8').includes('data-dg-density')), 'grid in bundle');
  assert.ok(readdirSync(join(viteOut, 'assets')).some((f) => f.endsWith('.css')), 'styles.css bundled');

  // SvelteKit app: the page prerenders the grid with its rows (the svelte export condition and SSR both work).
  const html = readFileSync(join(root, 'kit-app/build/index.html'), 'utf8');
  assert.match(html, /role="grid"/);
  assert.match(html, /data-row-id="2"/);
  assert.match(html, /Grace Hopper/);
  // …inside DataGridThemeProvider, whose theme and mode are on the server-rendered root.
  assert.match(html, /data-dg-mode="dark"/);
  assert.match(html, /data-dg-theme="material"/);
  // The README's examples prerender with their rows.
  const quick = readFileSync(join(root, 'kit-app/build/readme-quick-start.html'), 'utf8');
  assert.match(quick, /role="grid"/);
  assert.match(quick, /Grace Hopper/);
  for (const name of ['infinite', 'theming']) assert.match(readFileSync(join(root, `kit-app/build/readme-${name}.html`), 'utf8'), /role="grid"/);
  const refPage = readFileSync(join(root, 'kit-app/build/readme-ref.html'), 'utf8');
  assert.match(refPage, /Export CSV/);
  assert.match(refPage, /Ada Lovelace/);
  console.log('packed package: ok');
} finally {
  if (keep) console.log(`kept ${root}`);
  else rmSync(root, { recursive: true, force: true });
}
