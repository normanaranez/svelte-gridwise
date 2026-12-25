import { expect, test } from '@playwright/test';
import { mockRepoStats } from '../helpers';

// Phase 1 docs shell (D3): SvelteKit prerenders <slug>.html, which Pages serves at /<slug> with a 200.
test.beforeEach(({ page }) => mockRepoStats(page));

test.describe('docs shell', () => {
  test('serves a page at /<slug> with a 200 and no trailing-slash redirect', async ({ request }) => {
    const res = await request.get('/getting-started', { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('text/html');
    // Prerendered: the grid is in the HTML before any script runs.
    const html = await res.text();
    expect(html).toContain('role="grid"');
    expect(html).toContain('<link rel="canonical" href="https://normanaranez.github.io/svelte-gridwise/getting-started"');
  });

  test('renders the example with its own source', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/getting-started');
    const example = page.locator('[data-example="BasicGrid"]');
    await expect(example.getByRole('grid')).toBeVisible();
    // React's BasicGrid: seven person columns over 500 rows, of which only the visible ones are rendered.
    await expect(example.getByRole('columnheader', { name: /^First name/ })).toBeVisible();
    await expect(example.getByRole('columnheader', { name: /^Joined/ })).toBeVisible();
    await expect(example.locator('[data-row-id="p1"]').first()).toBeVisible();
    await expect(example.getByText('BasicGrid.svelte')).toBeVisible();
    await example.getByRole('tab', { name: 'Code' }).click();
    await expect(example.locator('pre code')).toContainText("import { DataGrid, type GridColumnDef } from '@gridwise/svelte';");
    expect(errors).toEqual([]);
  });

  test('navigates between pages from the sidebar', async ({ page }) => {
    // The overview is full width (no sidebar), as React's; start on a docs page.
    await page.goto('/features/sorting');
    await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Getting Started' }).click();
    await expect(page).toHaveURL(/\/getting-started$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Getting Started');
    await expect(page).toHaveTitle('Getting Started — GridWise Svelte Data Grid');
  });

  test('lists every page in the sitemap', async ({ request }) => {
    const res = await request.get('/sitemap.xml');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).not.toContain('text/html');
    const xml = await res.text();
    expect(xml).toContain('<loc>https://normanaranez.github.io/svelte-gridwise/</loc>');
    expect(xml).toContain('<loc>https://normanaranez.github.io/svelte-gridwise/getting-started</loc>');
  });

  test('answers an unknown path with the noindex 404 page', async ({ page }) => {
    const res = await page.goto('/no-such-page');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });
});
