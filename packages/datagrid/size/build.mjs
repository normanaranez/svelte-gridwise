// Builds each measured entry on its own (see size/vite.config.ts).
import { readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { build } from 'vite';

const config = new URL('./vite.config.ts', import.meta.url).pathname;
const dist = new URL('./dist/', import.meta.url);
rmSync(dist, { recursive: true, force: true });
for (const entry of ['index', 'headless', 'deps']) {
  process.env.SIZE_ENTRY = entry;
  await build({ configFile: config, logLevel: 'warn' });
}

// A chunk the entry imports statically (shared with a lazy chunk, e.g. `exportModel`) is part of the eager bundle:
// rename it `eager-*` so `.size-limit.json` counts it with the entry, and only truly lazy chunks stay `lazy-*`.
for (const entry of ['index', 'headless']) {
  const code = readFileSync(new URL(`${entry}.js`, dist), 'utf8');
  const prefix = `lazy-${entry}-`;
  const eager = new Set([...code.matchAll(/(?:^|[;}\s])import[^()'"]*?from\s*["']\.\/([^"']+)["']/g)].map((m) => m[1]).filter((f) => f.startsWith(prefix)));
  if (eager.size === 0) continue;
  const files = readdirSync(dist).filter((f) => f.endsWith('.js'));
  for (const f of files) {
    let text = readFileSync(new URL(f, dist), 'utf8');
    for (const e of eager) text = text.replaceAll(`./${e}`, `./${e.replace(prefix, `eager-${entry}-`)}`);
    writeFileSync(new URL(f, dist), text);
  }
  for (const e of eager) renameSync(new URL(e, dist), new URL(e.replace(prefix, `eager-${entry}-`), dist));
}
