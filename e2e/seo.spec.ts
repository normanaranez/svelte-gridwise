import { expect, test } from '@playwright/test';
import { startDocsServer } from '../apps/docs/scripts/server.mjs';

// GitHub Pages serves deep links through 404.html (HTTP 404, never indexed), so the
// build writes one HTML file per route with its own head. `vite preview` answers any
// path with index.html and a 200, so these read the built files by their real names.
// Svelte's server renderer writes a void element's end as `"/>` where React's index.html template has `" />`, so the
// <link> and <meta> strings below end that way; the 404 page's tag is written by the build (vite.config.ts), as React's.

test('each route has its own built HTML with title, description and canonical URL', async ({ request }) => {
  const res = await request.get('/features/sorting.html');
  expect(res.status()).toBe(200);
  const html = await res.text();
  expect(html).toContain('<title>Sorting — GridWise Svelte Data Grid</title>');
  expect(html).toMatch(/<meta name="description" content="Click a header [^"]*sort ascending/);
  expect(html).toContain('<link rel="canonical" href="https://normanaranez.github.io/svelte-gridwise/features/sorting"/>');
  expect(html).toContain('<meta property="og:title" content="Sorting — GridWise Svelte Data Grid"/>');
  expect(html.match(/<title>/g)).toHaveLength(1);
  expect(html.match(/<meta name="description"/g)).toHaveLength(1);
});

test('the home page keeps the site title and gets a canonical URL', async ({ request }) => {
  const html = await (await request.get('/index.html')).text();
  expect(html).toContain('<title>GridWise — the fast, flexible Svelte data grid</title>');
  expect(html).toContain('<link rel="canonical" href="https://normanaranez.github.io/svelte-gridwise/"/>');
});

test('sitemap.xml lists every docs page', async ({ request }) => {
  const res = await request.get('/sitemap.xml');
  expect(res.headers()['content-type']).not.toContain('text/html');
  const xml = await res.text();
  expect(xml).toContain('<loc>https://normanaranez.github.io/svelte-gridwise/</loc>');
  expect(xml).toContain('<loc>https://normanaranez.github.io/svelte-gridwise/api/props</loc>');
  expect(xml).toContain('<loc>https://normanaranez.github.io/svelte-gridwise/features/tree-data</loc>');
  expect(xml.match(/<url>/g)!.length).toBeGreaterThan(40);
});

test('the 404 fallback page is kept out of search results', async ({ request }) => {
  const html = await (await request.get('/404.html')).text();
  expect(html).toContain('<meta name="robots" content="noindex" />');
});

test('the tab title follows client-side navigation', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('GridWise — the fast, flexible Svelte data grid');
  await page.goto('/getting-started');
  await expect(page).toHaveTitle('Getting Started — GridWise Svelte Data Grid');
  await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Tree Data' }).click();
  await expect(page).toHaveTitle('Tree Data — GridWise Svelte Data Grid');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://normanaranez.github.io/svelte-gridwise/features/tree-data');
});

test('a link to a route’s .html file opens the route', async ({ page }) => {
  await page.goto('/features/sorting.html');
  await expect(page).toHaveURL(/\/features\/sorting$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Sorting' })).toBeVisible();
});

test('the .html rewrite keeps the query and the hash', async ({ page }) => {
  await page.goto('/features/sorting.html?q=1#x');
  await expect(page).toHaveURL(/\/features\/sorting\?q=1#x$/);
  expect(new URL(page.url()).pathname).toBe('/features/sorting');
  await expect(page.getByRole('heading', { level: 1, name: 'Sorting' })).toBeVisible();
});

test('the .html rewrite works under the GitHub Pages base path', async ({ page }) => {
  // The public build (built by the webServer command into build-public with DOCS_BASE=/svelte-gridwise, as site.spec).
  const server = await startDocsServer({ root: 'build-public', port: 0, base: '/svelte-gridwise' });
  try {
    await page.goto(`${server.url}/features/sorting.html?q=1#x`);
    await expect(page.getByRole('heading', { level: 1, name: 'Sorting' })).toBeVisible();
    const url = new URL(page.url());
    expect(url.pathname + url.search + url.hash).toBe('/svelte-gridwise/features/sorting?q=1#x');
    await page.goto(`${server.url}/index.html`);
    await expect(page).toHaveTitle('GridWise — the fast, flexible Svelte data grid');
    // React's rewrite drops `/index.html` whole, so the home page ends without a slash (GitHub Pages redirects a reload).
    expect(new URL(page.url()).pathname).toBe('/svelte-gridwise');
  } finally {
    await server.close();
  }
});
