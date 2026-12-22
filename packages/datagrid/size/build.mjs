// Builds each measured entry on its own (see size/vite.config.ts).
import { rmSync } from 'node:fs';
import { build } from 'vite';

const config = new URL('./vite.config.ts', import.meta.url).pathname;
rmSync(new URL('./dist', import.meta.url), { recursive: true, force: true });
for (const entry of ['index', 'headless', 'deps']) {
  process.env.SIZE_ENTRY = entry;
  await build({ configFile: config, logLevel: 'warn' });
}
