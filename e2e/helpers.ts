import { expect, type Locator, type Page } from '@playwright/test';

// The parts of React's e2e/helpers.ts the ported specs use. The docs' <Example> is a `section` titled by its heading,
// as React's is, so the locators are React's.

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

export function header(grid: Locator, id: string): Locator {
  return grid.locator(`[role="columnheader"][data-col-id="${id}"]`);
}
