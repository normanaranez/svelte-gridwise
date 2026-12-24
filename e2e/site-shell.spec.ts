import { expect, test } from '@playwright/test';
import { startDocsServer } from '../apps/docs/scripts/server.mjs';
import { siteDescription, siteTitle } from '../apps/docs/src/nav';

// Step B site shell: coming-soon pages, the sitemap, the nav's Soon badge, the theme toggle and the skip link.
const REACT_HOTKEYS = 'https://normanaranez.github.io/react-gridwise/hotkeys';

test.describe('site shell', () => {
  test('a coming-soon page is noindex, links React and fakes no grid', async ({ page }) => {
    await page.goto('/hotkeys');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hotkeys');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    const react = page.getByRole('link', { name: 'See it in the React docs', exact: true });
    await expect(react).toHaveAttribute('href', REACT_HOTKEYS);
    await expect(page.locator('[role="grid"], [role="treegrid"]')).toHaveCount(0);
  });

  test('a ready page is indexable', async ({ page }) => {
    await page.goto('/features/sorting');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sorting');
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://normanaranez.github.io/svelte-gridwise/features/sorting');
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://normanaranez.github.io/svelte-gridwise/features/sorting');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Sorting · GridWise for Svelte');
  });

  test("the overview has the site's title and description", async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(siteTitle);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', siteDescription);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('The fast, flexible Svelte data grid');
  });

  test('the sitemap lists the 45 ready pages and nothing else', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]!);
    expect(locs).toHaveLength(45);
    expect(locs.filter((l) => l.includes('/hotkeys') || l.includes('/spikes'))).toEqual([]);
  });

  test('the docs nav badges Hotkeys, and only Hotkeys, as Soon', async ({ page }) => {
    await page.goto('/features/sorting');
    const nav = page.getByRole('navigation', { name: 'Documentation' });
    await expect(nav.getByText('Soon', { exact: true })).toHaveCount(1);
    await expect(nav.getByRole('link', { name: /^Hotkeys/ }).getByText('Soon', { exact: true })).toBeVisible();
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

  test('applies a stored dark theme before the page script runs', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('docs:mode', 'dark'));
    await page.route('**/_app/**/*.js', (route) => route.abort());
    await page.goto('/features/sorting');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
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
});
