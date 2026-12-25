import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type APIRequestContext, type Page } from '@playwright/test';
import { startDocsServer } from '../apps/docs/scripts/server.mjs';
import { statusOf } from '../apps/docs/src/featureStatus';
import { pages, siteUrl } from '../apps/docs/src/nav';
import { mockRepoStats } from './helpers';

// The docs site's quality gate (Step B): every page in the nav, as GitHub Pages serves the public build under the
// repo's base path. A page answers 200, logs no console or page errors, links only to pages that exist, and passes
// axe in light and dark; a coming-soon page is noindex and out of the sitemap. A link written as `/features/x`
// instead of with `href()` misses the base path and fails here, which a crawl at the root would never see.
const BASE = '/svelte-gridwise';
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const MOBILE = { width: 390, height: 844 };
const DESKTOP = { width: 1400, height: 900 };

// The webServer command builds the public site (no spike pages) into build-public with DOCS_BASE=/svelte-gridwise;
// each worker serves it the way Pages does (scripts/server.mjs: unknown paths are 404).
const test = base.extend<object, { site: string }>({
  site: [
    // oxlint-disable-next-line no-empty-pattern -- Playwright fixtures take their dependencies destructured.
    async ({}, use) => {
      const server = await startDocsServer({ root: 'build-public', port: 0, base: BASE });
      await use(server.url);
      await server.close();
    },
    { scope: 'worker' },
  ],
});

test.beforeEach(({ page }) => mockRepoStats(page));

/** Links already checked by this worker: most pages share the header, nav and footer. */
const checkedLinks = new Map<string, number>();

async function checkLinks(page: Page, request: APIRequestContext, site: string) {
  const { origin } = new URL(site);
  const hrefs = await page.locator('a[href]').evaluateAll((as) => [...new Set(as.map((a) => (a as HTMLAnchorElement).href))]);
  const bad: string[] = [];
  for (const href of hrefs) {
    const url = new URL(href);
    if (url.origin !== origin) continue;
    url.hash = '';
    const key = url.href;
    let status = checkedLinks.get(key);
    if (status === undefined) {
      status = (await request.get(key, { maxRedirects: 0 })).status();
      checkedLinks.set(key, status);
    }
    if (status !== 200 || !url.pathname.startsWith(BASE)) bad.push(`${url.pathname} → ${status}`);
  }
  expect(bad, 'internal links that do not resolve under the base path').toEqual([]);
}

async function axe(page: Page, mode: 'light' | 'dark') {
  await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', mode);
  // Examples hide on a dark page until they have their colour mode (app.css); scan them once they show.
  await expect(page.locator('[data-example-demo]:not([data-theme-ready])')).toHaveCount(0);
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const found = results.violations.map((v) => `${mode} ${v.id}: ${v.help} — ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
  expect(found).toEqual([]);
}

async function checkPage(page: Page, request: APIRequestContext, site: string, slug: string) {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`page: ${e.message}`));
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });

  const res = await page.goto(`${site}/${slug}`);
  expect(res?.status()).toBe(200);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('h1').first()).toBeVisible();

  const robots = page.locator('meta[name="robots"]');
  if (statusOf(slug) === 'soon') await expect(robots).toHaveAttribute('content', 'noindex');
  else await expect(robots).toHaveCount(0);

  await checkLinks(page, request, site);
  await axe(page, 'light');
  await axe(page, 'dark');
  expect(errors).toEqual([]);
}

const label = (slug: string) => `/${slug}`;

test.describe('docs site at 1400px', () => {
  test.use({ viewport: DESKTOP });
  for (const { slug } of pages) {
    test(`${label(slug)} loads cleanly, links resolve and axe passes in light and dark`, async ({ page, request, site }) => {
      await checkPage(page, request, site, slug);
    });
  }
});

test.describe('docs site at 390px', () => {
  test.use({ viewport: MOBILE });
  for (const { slug, layout } of pages.slice(0, 10)) {
    test(`${label(slug)} loads cleanly with the nav collapsed`, async ({ page, request, site }) => {
      await checkPage(page, request, site, slug);
      await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible();
      // Full-width pages (overview, playground) have no side nav at any width.
      const sideNav = page.getByRole('navigation', { name: 'Documentation' });
      if (layout === 'full') await expect(sideNav).toHaveCount(0);
      else await expect(sideNav).toBeHidden();
    });
  }
});

test('the sitemap lists exactly the ready pages, under the site URL', async ({ request, site }) => {
  const res = await request.get(`${site}/sitemap.xml`);
  expect(res.status()).toBe(200);
  const locs = [...(await res.text()).matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]!).sort();
  const ready = pages.filter((p) => statusOf(p.slug) === 'ready').map((p) => `${siteUrl}${p.slug}`).sort();
  expect(locs).toEqual(ready);
  // Hotkeys, the last soon page, is in it since the keyboard and accessibility pass (Step C group 16).
  expect(locs).toContain(`${siteUrl}hotkeys`);
});

test('a link written without the base path fails the crawl', async ({ request, site }) => {
  // What `<a href="/features/sorting">` in a page would point at: the host root, not the site.
  const { origin } = new URL(site);
  expect((await request.get(`${origin}/features/sorting`)).status()).toBe(404);
  expect((await request.get(`${site}/features/sorting`)).status()).toBe(200);
});

test('a dark page hides its prerendered examples until they have their colour mode', async ({ page, site }) => {
  // The examples are prerendered light; scripts blocked, the page stays as the server and app.html's script left it.
  await page.addInitScript(() => localStorage.setItem('docs:mode', 'dark'));
  await page.route('**/_app/**/*.js', (route) => route.abort());
  await page.goto(`${site}/features/sorting`);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const demo = page.locator('[data-example-demo]').first();
  await expect(demo.locator('.dg-root').first()).toHaveAttribute('data-dg-mode', 'light');
  await expect(demo).toHaveCSS('visibility', 'hidden');
  // With scripts, the example takes the dark mode and shows.
  await page.unrouteAll();
  await page.reload();
  await expect(demo).toHaveCSS('visibility', 'visible');
  await expect(demo.locator('.dg-root').first()).toHaveAttribute('data-dg-mode', 'dark');
});

test('a page with another stored grid theme hides its prerendered examples until they take it', async ({ page, site }) => {
  // The examples are prerendered with the GridWise theme; app.html marks a page whose stored preset differs.
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => localStorage.setItem('docs:theme', 'material'));
  await page.route('**/_app/**/*.js', (route) => route.abort());
  await page.goto(`${site}/features/sorting`);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const demo = page.locator('[data-example-demo]').first();
  await expect(demo.locator('.dg-root').first()).toHaveAttribute('data-dg-theme', 'gridwise');
  await expect(demo).toHaveCSS('visibility', 'hidden');
  await page.unrouteAll();
  await page.reload();
  await expect(demo).toHaveCSS('visibility', 'visible');
  await expect(demo.locator('.dg-root').first()).toHaveAttribute('data-dg-theme', 'material');
});

test('a light page with the default grid theme shows its prerendered examples at once', async ({ page, site }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.route('**/_app/**/*.js', (route) => route.abort());
  await page.goto(`${site}/features/sorting`);
  await expect(page.locator('[data-example-demo]').first()).toHaveCSS('visibility', 'visible');
});

test('the external controls example drives the grid through bind:this', async ({ page, site }) => {
  await page.goto(`${site}/features/external-controls`);
  const example = page.locator('[data-example="ExternalControls"]');
  const grid = example.getByRole('grid');
  await expect(grid.locator('[data-row-id]').first()).toBeVisible();
  // The app's Shortcuts button opens the grid's dialog (openShortcuts), and focus comes back to it.
  const shortcuts = example.getByRole('button', { name: 'Shortcuts', exact: true });
  await shortcuts.click();
  const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(shortcuts).toBeFocused();

  // A layout change (sorting) reaches the app's Undo button through onConfigChange.
  const undo = example.getByRole('button', { name: 'Undo', exact: true });
  await expect(undo).toBeDisabled();
  await grid.getByRole('columnheader', { name: /^First name/ }).click();
  await expect(undo).toBeEnabled();

  await example.getByRole('searchbox', { name: 'Search people' }).fill('zzzz-nobody');
  await expect(grid.locator('[data-row-id]')).toHaveCount(0);
  await example.getByRole('searchbox', { name: 'Search people' }).fill('');

  await example.getByRole('button', { name: 'Save view' }).click();
  await expect(example.getByRole('combobox', { name: 'Saved view' })).toHaveValue(/.+/);
  await expect(example.getByRole('option', { name: 'View 1' })).toHaveCount(1);

  await example.getByRole('button', { name: 'Filters', exact: true }).click();
  await expect(example.locator('[data-dg-sidebar]')).toBeVisible();
});

test.describe('the overview at 1400px', () => {
  test.use({ viewport: DESKTOP });

  // The crawl loads `/` without scrolling, so the demos behind LazyMount (StyledShowcase, the bento's MiniDemos, the
  // feature tour) stay placeholders there. Here every one mounts, every tour tab opens, and each state is checked.
  test('every lazy demo and every feature tour tab mounts with no errors and passes axe in light and dark', async ({ page, site }) => {
    test.setTimeout(300_000);
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console: ${m.text()}`);
    });
    page.on('pageerror', (e) => errors.push(`page: ${e.message}`));
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await page.goto(`${site}/`);
    await page.waitForLoadState('networkidle');

    const placeholders = page.locator('.ov-skeleton[role="status"]');
    expect(await placeholders.count(), 'the overview has lazy demos').toBeGreaterThan(0);
    // Step down the page so each LazyMount comes into view; the page grows as demos mount, so re-read its height.
    for (let y = 0; y < (await page.evaluate(() => document.documentElement.scrollHeight)); y += 400) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await page.waitForTimeout(50);
    }
    await expect(placeholders).toHaveCount(0);
    expect(errors, 'console and page errors while the demos mount').toEqual([]);

    const tour = page.locator('[data-feature-tour]');
    // The tour's own tabs, not each example's Preview/Code switch.
    const tabs = tour.getByRole('tablist', { name: 'Feature tour' }).getByRole('tab');
    await expect(tabs).toHaveCount(5);
    for (const name of await tabs.allTextContents()) {
      const tab = tabs.filter({ hasText: name });
      // A demo that throws usually breaks what follows too; report its error rather than the symptom.
      try {
        await tab.click();
        await expect(tab).toHaveAttribute('aria-selected', 'true');
        const grid = tour.locator('[role="tabpanel"] [data-example-demo] .dg-root').first();
        await expect(grid.locator('[data-row-id]').first(), `${name}: rows`).toBeVisible();
        await axe(page, 'light');
        await axe(page, 'dark');
      } finally {
        expect(errors, `${name}: console and page errors`).toEqual([]);
      }
    }
  });
});
