import { expect, test } from '@playwright/test';

// Spike S1 in a real browser: 10k rows, only the window renders, and data, count and scroll changes reach the DOM.
test.describe('virtualizer spike', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/spikes/virtualizer');
    await expect(page.locator('[data-index="0"]')).toBeVisible();
  });

  test('renders only the visible window of 10 000 rows', async ({ page }) => {
    const count = await page.locator('[data-index]').count();
    expect(count).toBeGreaterThan(15);
    expect(count).toBeLessThan(40);
  });

  test('scrolling to the end renders the last row and drops the first', async ({ page }) => {
    await page.getByTestId('scroller').evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await expect(page.locator('[data-index="9999"]')).toHaveText('Row 9999');
    await expect(page.locator('[data-index="0"]')).toHaveCount(0);
  });

  test('replacing the data and changing the count update the rows', async ({ page }) => {
    await page.getByRole('button', { name: 'Replace data' }).click();
    await expect(page.locator('[data-index="0"]')).toHaveText('New 0');
    await page.getByTestId('scroller').evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await page.getByRole('button', { name: 'Toggle count' }).click();
    // 50 rows after scrolling to the end of 10 000: the window follows the new, shorter list.
    await expect(page.locator('[data-index="49"]')).toHaveText('New 49');
    await expect(page.locator('[data-index="9999"]')).toHaveCount(0);
  });
});
