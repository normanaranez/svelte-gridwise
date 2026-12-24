import { defineConfig, devices } from '@playwright/test';

const port = 5199;
const chrome = { ...devices['Desktop Chrome'], viewport: { width: 1400, height: 900 } };

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01 } },
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'on-first-retry',
    viewport: { width: 1400, height: 900 },
  },
  projects: [{ name: 'chromium', use: chrome }],
  webServer: {
    // Two builds: the public site into build-public (site-shell.spec checks the spike pages 404 there), then the e2e
    // site with the spike pages (VITE_DOCS_SPIKES=1) into build, served the way GitHub Pages serves it (serve.mjs).
    command: `DOCS_OUT=build-public pnpm --filter docs build && VITE_DOCS_SPIKES=1 pnpm --filter docs build && pnpm --filter docs preview ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
