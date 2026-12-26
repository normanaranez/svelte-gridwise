// Screenshots for the README (`.github/assets/*-{light,dark}.png`), taken from this repo's own docs site so every
// picture shows the Svelte grid. Build the public site first (`DOCS_BASE=/svelte-gridwise DOCS_OUT=build-public
// pnpm --filter docs build`), then run it in Playwright's Docker image so fonts match CI:
//   docker run --rm --ipc=host --user "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD":/work -w /work \
//     mcr.microsoft.com/playwright:v1.65.2-noble node scripts/readme-assets.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { startDocsServer } from '../apps/docs/scripts/server.mjs';

const out = new URL('../.github/assets/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const server = await startDocsServer({ root: 'build-public', port: 0, base: '/svelte-gridwise' });
const browser = await chromium.launch();

/** Each shot: a page, what to do there, and the element to capture. */
const shots = [
  { name: 'live', path: '/', target: (p) => p.locator('section[aria-label="Live demo"]'), settle: 2500 },
  {
    name: 'tour',
    path: '/',
    target: (p) => p.locator('section[aria-labelledby="everything"] [data-example-demo]').first(),
    // The feature tour mounts when it scrolls into view.
    before: (p) => p.locator('section[aria-labelledby="everything"]').scrollIntoViewIfNeeded(),
    act: async (p) => {
      const section = p.locator('section[aria-labelledby="everything"]');
      await section.scrollIntoViewIfNeeded();
      const grid = section.getByRole('grid').or(section.getByRole('treegrid')).first();
      await grid.waitFor();
      await section.getByRole('searchbox').or(section.getByPlaceholder(/Search/)).first().fill('a');
      await section.getByRole('tab', { name: 'Columns' }).first().click();
    },
  },
  { name: 'compare', path: '/', target: (p) => p.locator('section[aria-labelledby="compare"]') },
  { name: 'team', path: '/', viewport: { width: 1080, height: 900 }, before: (p) => p.locator('section[aria-labelledby="style-it"]').scrollIntoViewIfNeeded(), target: (p) => p.locator('figure', { has: p.locator('[aria-label="Team directory"]') }) },
  { name: 'ledger', path: '/', viewport: { width: 1080, height: 900 }, before: (p) => p.locator('section[aria-labelledby="style-it"]').scrollIntoViewIfNeeded(), target: (p) => p.locator('figure', { has: p.locator('[aria-label="Expense ledger"]') }) },
  { name: 'tree', path: '/features/tree-data', viewport: { width: 1600, height: 900 }, target: (p) => p.locator('[aria-label="Files"]').first() },
];

try {
  for (const mode of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    await context.addInitScript((m) => localStorage.setItem('docs:mode', m), mode);
    await context.route('https://api.npmjs.org/**', (r) => r.fulfill({ json: { downloads: 0 } }));
    await context.route('https://api.github.com/**', (r) => r.fulfill({ json: {} }));
    const page = await context.newPage();
    for (const shot of shots) {
      await page.setViewportSize(shot.viewport ?? { width: 1280, height: 900 });
      await page.goto(`${server.url}${shot.path}`);
      // The sticky site header would cover the top of a tall element.
      await page.addStyleTag({ content: 'header.sticky { display: none !important; }' });
      if (shot.before) await shot.before(page);
      const el = shot.target(page);
      await el.scrollIntoViewIfNeeded();
      await page.waitForTimeout(500);
      if (shot.act) await shot.act(page);
      await page.waitForTimeout(shot.settle ?? 500);
      await el.screenshot({ path: `${out}${shot.name}-${mode}.png`, animations: 'disabled' });
      console.log(`${shot.name}-${mode}.png`);
    }
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
