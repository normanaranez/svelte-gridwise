import { expect, test } from '@playwright/test';
import { startDocsServer } from '../apps/docs/scripts/server.mjs';
import { siteDescription, siteTitle } from '../apps/docs/src/nav';
import { mockRepoStats } from './helpers';

// Step B site shell: page statuses, the sitemap, the nav's Soon badge, the theme toggle and the skip link. No page is
// coming soon since Hotkeys landed (Step C group 16); featureStatus.test covers the mechanism with a sample.

test.beforeEach(({ page }) => mockRepoStats(page));

test.describe('site shell', () => {
  test('the Hotkeys page is ready: indexable, with a live example and no coming-soon notice', async ({ page }) => {
    await page.goto('/hotkeys');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hotkeys');
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'See it in the React docs', exact: true })).toHaveCount(0);
    await expect(page.locator('[role="grid"], [role="treegrid"]')).toHaveCount(1);
  });

  test('a ready page is indexable', async ({ page }) => {
    await page.goto('/features/sorting');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sorting');
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://normanaranez.github.io/svelte-gridwise/features/sorting');
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://normanaranez.github.io/svelte-gridwise/features/sorting');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Sorting — GridWise Svelte Data Grid');
  });

  test("the overview has the site's title and description", async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(siteTitle);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', siteDescription);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('The fast, flexible Svelte data grid');
  });

  test('the sitemap lists all 47 pages, Hotkeys included, and no spike', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]!);
    expect(locs).toHaveLength(47);
    expect(locs.filter((l) => l.endsWith('/hotkeys'))).toHaveLength(1);
    expect(locs.filter((l) => l.includes('/spikes'))).toEqual([]);
  });

  test('the docs nav badges no page as Soon', async ({ page }) => {
    await page.goto('/features/sorting');
    const nav = page.getByRole('navigation', { name: 'Documentation' });
    await expect(nav.getByRole('link', { name: /^Hotkeys/ })).toBeVisible();
    await expect(nav.getByText('Soon', { exact: true })).toHaveCount(0);
  });

  test('the theme toggle switches the page theme and remembers it', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/features/sorting');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'light');
    const toggle = page.getByRole('button', { name: /^Color theme:/ });
    // system → light → dark, as React's toggle cycles.
    await expect(toggle).toHaveAccessibleName('Color theme: system');
    await toggle.click();
    await toggle.click();
    await expect(toggle).toHaveAccessibleName('Color theme: dark');
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(toggle).toHaveAccessibleName('Color theme: dark');
  });

  test("the example settings set every example's grid theme and direction, and remember the theme", async ({ page }) => {
    // React's ExampleSettings: in the header from 2xl (1536px), in the menu below. ExampleFrame passes the choice on
    // through DataGridThemeProvider and a dir wrapper.
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto('/features/pinning');
    const roots = page.locator('[data-example-demo] .dg-root');
    await expect(roots.first()).toHaveAttribute('data-dg-theme', 'gridwise');
    const picker = page.getByRole('combobox', { name: 'Grid theme for examples' });
    await picker.selectOption('material');
    await expect(roots.first()).toHaveAttribute('data-dg-theme', 'material');
    for (const root of await roots.all()) await expect(root).toHaveAttribute('data-dg-theme', 'material');
    // The colour mode still comes from the site.
    await expect(roots.first()).toHaveAttribute('data-dg-mode', 'light');

    const rtl = page.getByRole('button', { name: 'Right-to-left examples' });
    await expect(rtl).toHaveAttribute('aria-pressed', 'false');
    await rtl.click();
    await expect(rtl).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-example-demo]').first()).toHaveAttribute('dir', 'rtl');
    // The start-pinned column moves to the right edge.
    const grid = page.locator('[data-example-demo]').first().getByRole('grid');
    const header = grid.getByRole('columnheader', { name: /^First name/ });
    const [gridBox, headerBox] = [await grid.boundingBox(), await header.boundingBox()];
    expect(headerBox!.x + headerBox!.width).toBeGreaterThan(gridBox!.x + gridBox!.width - 40);

    // As in React, the theme is stored and the direction is not.
    await page.reload();
    await expect(picker).toHaveValue('material');
    await expect(roots.first()).toHaveAttribute('data-dg-theme', 'material');
    await expect(page.locator('[data-example-demo]').first()).toHaveAttribute('dir', 'ltr');
  });

  test('the menu has the example settings, with a visible label, below 2xl', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto('/features/sorting');
    await expect(page.getByRole('combobox', { name: 'Grid theme for examples' })).toBeHidden();
    await page.getByRole('button', { name: 'Open navigation' }).click();
    const dialog = page.getByRole('dialog', { name: 'Navigation' });
    await expect(dialog.getByText('Grid theme', { exact: true })).toBeVisible();
    await dialog.getByRole('combobox', { name: 'Grid theme for examples' }).selectOption('antd');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-example-demo] .dg-root').first()).toHaveAttribute('data-dg-theme', 'antd');
  });

  test('applies a stored dark theme before the page script runs', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('docs:mode', 'dark'));
    await page.route('**/_app/**/*.js', (route) => route.abort());
    await page.goto('/features/sorting');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  // FEATURE_PARITY §8 "Search metadata": React's side nav filters pages by title and by their nav `keywords`.
  test('the nav filter matches page titles and keywords', async ({ page }) => {
    await page.goto('/features/sorting');
    const navEl = page.getByRole('navigation', { name: 'Documentation' });
    const filter = navEl.getByRole('searchbox', { name: 'Search documentation' });
    // "freeze" is only in Pinning's keywords.
    await filter.fill('freeze');
    await expect(navEl.getByRole('link')).toHaveText(['Pinning']);
    // A title match.
    await filter.fill('tree data');
    await expect(navEl.getByRole('link', { name: 'Tree Data', exact: true })).toBeVisible();
    await expect(navEl.getByRole('link', { name: 'Pinning', exact: true })).toHaveCount(0);
    await filter.fill('');
    await expect(navEl.getByRole('link', { name: 'Pinning', exact: true })).toBeVisible();
    await expect(navEl.getByRole('link', { name: 'Sorting', exact: true })).toBeVisible();
  });

  test('has a skip link to the content', async ({ page }) => {
    await page.goto('/features/sorting');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toHaveAttribute('href', '#content');
    await expect(page.locator('main#content')).toHaveCount(1);
  });

  test('the mobile menu opens a navigation dialog that Escape closes', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto('/features/sorting');
    const open = page.getByRole('button', { name: 'Open navigation' });
    await open.click();
    const dialog = page.getByRole('dialog', { name: 'Navigation' });
    await expect(dialog.getByRole('link', { name: 'Filtering' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeFocused();
  });

  test('the public build (no VITE_DOCS_SPIKES) answers the spike pages with a 404', async ({ request }) => {
    // The webServer command builds the public site into apps/docs/build-public, under the Pages base path, before the
    // e2e build (with spikes).
    const server = await startDocsServer({ root: 'build-public', port: 0, base: '/svelte-gridwise' });
    try {
      const res = await request.get(`${server.url}/spikes/virtualizer`);
      expect(res.status()).toBe(404);
      expect((await request.get(`${server.url}/features/sorting`)).status()).toBe(200);
    } finally {
      await server.close();
    }
  });
  for (const [how, clipboard, label] of [
    ['missing', 'undefined', 'Copy'],
    ['refusing', "{ writeText: () => Promise.reject(new DOMException('Write permission denied.', 'NotAllowedError')) }", 'Copy'],
    ['writing', '{ writeText: () => Promise.resolve() }', 'Copied'],
  ] as const) {
    test(`copy buttons say "${label}" with the clipboard ${how}, and log no errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      // Insecure origins have no navigator.clipboard; a denied permission rejects writeText.
      await page.addInitScript(`Object.defineProperty(navigator, 'clipboard', { configurable: true, value: ${clipboard} })`);
      await page.goto('/getting-started');
      await page.waitForLoadState('networkidle');
      const install = page.getByRole('tablist', { name: 'Package manager' }).locator('xpath=..').getByRole('button', { name: 'Copy' });
      await install.click();
      const block = page.locator('[data-code-block]').first();
      await block.hover();
      await block.getByRole('button', { name: 'Copy' }).click();
      await page.waitForTimeout(200);
      // A button says Copied only once the clipboard took the text.
      await expect(page.getByRole('tablist', { name: 'Package manager' }).locator('xpath=..').getByRole('button').last()).toHaveText(label);
      await expect(block.getByRole('button').first()).toHaveText(label);
      expect(errors).toEqual([]);
    });
  }
});
