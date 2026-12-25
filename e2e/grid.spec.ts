import { expect, test, type Locator } from '@playwright/test';
import { header, openExample } from './helpers';

// Twin of React's e2e/grid.spec.ts, so far only its RTL test (the others come with their feature groups), plus
// Svelte-only RTL checks jsdom can't make (tests/components/Rtl.test.ts covers the logic): arrow keys moving real focus
// across the screen, a resize drag in RTL, and the column virtualizer scrolling to the start side.

const box = async (l: Locator) => (await l.boundingBox())!;
const cell = (grid: Locator, row: number, col: string) => grid.locator(`[role="row"][aria-rowindex="${row}"] [role="gridcell"][data-col-id="${col}"]`);
const focusedCol = (grid: Locator) => grid.evaluate((g) => (g.contains(document.activeElement) ? ((document.activeElement as HTMLElement).dataset.colId ?? null) : null));

test('RTL puts start-pinned columns on the right', async ({ page }) => {
  const grid = await openExample(page, '/features/i18n-rtl', 'I18nRtl');
  const gridBox = (await grid.boundingBox())!;
  const first = (await header(grid, 'firstName').boundingBox())!;
  expect(first.x + first.width).toBeGreaterThan(gridBox.x + gridBox.width - 30);
});

test.describe('RTL in a real browser', () => {
  test('ArrowLeft moves focus to the next column, which is on its left; ArrowRight comes back', async ({ page }) => {
    const grid = await openExample(page, '/features/i18n-rtl', 'I18nRtl');
    const row = Number(await grid.locator('[role="row"][data-row-id]').first().getAttribute('aria-rowindex'));
    await cell(grid, row, 'firstName').click();
    await expect.poll(() => focusedCol(grid)).toBe('firstName');
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => focusedCol(grid)).toBe('lastName');
    expect((await box(cell(grid, row, 'lastName'))).x).toBeLessThan((await box(cell(grid, row, 'firstName'))).x);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => focusedCol(grid)).toBe('email');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => focusedCol(grid)).toBe('lastName');
  });

  test('Shift+ArrowLeft extends the range to the column on the left', async ({ page }) => {
    const grid = await openExample(page, '/features/i18n-rtl', 'I18nRtl');
    const row = Number(await grid.locator('[role="row"][data-row-id]').first().getAttribute('aria-rowindex'));
    await cell(grid, row, 'lastName').click();
    await page.keyboard.press('Shift+ArrowLeft');
    await expect(cell(grid, row, 'lastName')).toHaveAttribute('aria-selected', 'true');
    await expect(cell(grid, row, 'email')).toHaveAttribute('aria-selected', 'true');
    await expect(cell(grid, row, 'firstName')).not.toHaveAttribute('aria-selected', 'true');
  });

  test('End reaches the last column, scrolled into view on the left', async ({ page }) => {
    const grid = await openExample(page, '/features/i18n-rtl', 'I18nRtl');
    const row = Number(await grid.locator('[role="row"][data-row-id]').first().getAttribute('aria-rowindex'));
    await cell(grid, row, 'lastName').click();
    await page.keyboard.press('End');
    await expect.poll(() => focusedCol(grid)).toBe('joined');
    await expect(page.locator(':focus')).toBeInViewport();
    const g = await box(grid);
    const joined = await box(page.locator(':focus'));
    expect(joined.x).toBeLessThan(g.x + g.width / 2);
    await page.keyboard.press('Home');
    await expect.poll(() => focusedCol(grid)).toBe('firstName');
    await expect(page.locator(':focus')).toBeInViewport();
  });

  test('dragging a resize handle towards the left widens the column', async ({ page }) => {
    const grid = await openExample(page, '/features/i18n-rtl', 'I18nRtl');
    const target = header(grid, 'lastName');
    const before = (await box(target)).width;
    const handle = grid.getByRole('separator', { name: 'Resize Last name' });
    const h = await box(handle);
    // In RTL the handle sits on the column's left edge (its end).
    expect(Math.abs(h.x + h.width / 2 - (await box(target)).x)).toBeLessThan(8);
    await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
    await page.mouse.down();
    await page.mouse.move(h.x + h.width / 2 - 30, h.y + h.height / 2, { steps: 5 });
    await page.mouse.move(h.x + h.width / 2 - 60, h.y + h.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect.poll(async () => Math.round((await box(target)).width - before)).toBe(60);
  });
});
