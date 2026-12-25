import { expect, type Locator, type Page } from '@playwright/test';

// React's e2e/helpers.ts. The docs' <Example> is a `section` titled by its heading, as React's is, so the locators are
// React's.

/** The grid inside the example section with this title. */
export function exampleGrid(page: Page, title: string): Locator {
  return page.locator('section', { has: page.getByRole('heading', { name: title, exact: true }) }).getByRole('grid');
}

export function exampleSection(page: Page, title: string): Locator {
  return page.locator('section', { has: page.getByRole('heading', { name: title, exact: true }) });
}

export async function openExample(page: Page, path: string, title: string): Promise<Locator> {
  await page.goto(path);
  const grid = exampleGrid(page, title);
  await expect(grid.getByRole('row').nth(2)).toBeVisible();
  return grid;
}

/** Leaf header ids in display order (only rendered ones). */
export async function leafOrder(grid: Locator): Promise<string[]> {
  return grid
    .locator('[role="columnheader"]:not([data-header-group])')
    .evaluateAll((els) =>
      els
        .map((el) => ({ id: el.getAttribute('data-col-id') ?? '', x: el.getBoundingClientRect().left }))
        .filter((h) => h.id && !h.id.startsWith('__'))
        .sort((a, b) => a.x - b.x)
        .map((h) => h.id),
    );
}

export function header(grid: Locator, id: string): Locator {
  return grid.locator(`[role="columnheader"][data-col-id="${id}"]`);
}

/** Pointer drag with intermediate moves so dnd-kit's activation distance is passed. */
export async function drag(page: Page, from: Locator, to: Locator, offsetX = 0.25) {
  const a = await from.boundingBox();
  const b = await to.boundingBox();
  if (!a || !b) throw new Error('element not visible');
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 10, a.y + a.height / 2, { steps: 3 });
  await page.mouse.move(b.x + b.width * offsetX, b.y + b.height / 2, { steps: 12 });
  await page.waitForTimeout(100);
  await page.mouse.up();
}

/**
 * Answers the header's npm and GitHub count requests (RepoLinks) offline, for specs that fail on console errors: a
 * real request is slow, rate-limited by GitHub, and a 404 for a package npm has no stats for yet logs an error.
 */
export async function mockRepoStats(page: Page) {
  await page.route('https://api.npmjs.org/**', (route) => route.fulfill({ json: { downloads: 10 } }));
  await page.route('https://api.github.com/**', (route) => route.fulfill({ json: { stargazers_count: 3 } }));
}

/**
 * Records every text the drag contexts' live regions (`role="status"`, id `DndLiveRegion-…`, React's) show from page load on: a
 * region keeps only its latest announcement. Call before `page.goto`; read with `announcements`.
 */
export async function recordAnnouncements(page: Page) {
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { __dgAnnounced: string[] }).__dgAnnounced = seen;
    new MutationObserver((records) => {
      for (const r of records) {
        const host = r.target.nodeType === Node.TEXT_NODE ? r.target.parentElement : (r.target as Element);
        const text = host?.id.startsWith('DndLiveRegion-') ? host.textContent : null;
        if (text && seen.at(-1) !== text) seen.push(text);
      }
    }).observe(document, { subtree: true, childList: true, characterData: true });
  });
}

/** The announcements `recordAnnouncements` saw so far that match `about`, in order. */
export function announcements(page: Page, about: RegExp): Promise<string[]> {
  return page.evaluate((source) => (window as unknown as { __dgAnnounced: string[] }).__dgAnnounced.filter((a) => new RegExp(source, 'i').test(a)), about.source);
}
