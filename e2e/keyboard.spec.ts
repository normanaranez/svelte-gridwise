import { expect, test, type Locator, type Page } from '@playwright/test';
import { exampleGrid, exampleSection, openExample } from './helpers';

// What jsdom can't show about the keyboard (Svelte-only; React covers these keys in code): real focus moving through a
// virtualized grid, the shortcuts dialog's focus with a real keyboard, and two grids on one page keeping their keys.

/** Where DOM focus is: the focused cell's column, its row's aria-rowindex, and whether it is in this grid. */
const focusedCell = (grid: Locator) =>
  grid.evaluate((g) => {
    const el = document.activeElement as HTMLElement | null;
    const row = el?.closest('[role="row"]');
    return {
      inGrid: !!el && g.contains(el),
      role: el?.getAttribute('role') ?? null,
      col: el?.dataset.colId ?? null,
      colIndex: Number(el?.getAttribute('aria-colindex')),
      row: Number(row?.getAttribute('aria-rowindex')),
    };
  });

/** `col` is a column id, or its aria-colindex. */
const expectFocus = (grid: Locator, row: number, col: string | number) =>
  expect
    .poll(() => focusedCell(grid))
    .toMatchObject({ inGrid: true, role: 'gridcell', row, ...(typeof col === 'number' ? { colIndex: col } : { col }) });

/** One page, as the grid measures it: body height over row height, less the header rows. */
async function pageSize(grid: Locator): Promise<number> {
  return grid.evaluate((g) => {
    const first = g.querySelector<HTMLElement>('[role="row"][data-row-id]')!;
    const headerRows = Number(first.getAttribute('aria-rowindex')) - 1;
    return Math.max(1, Math.floor(g.clientHeight / first.getBoundingClientRect().height) - headerRows);
  });
}

const press = async (page: Page, key: string, times = 1) => {
  for (let i = 0; i < times; i++) await page.keyboard.press(key);
};

test.describe('keyboard in a real browser', () => {
  test('arrows, Home/End, PageUp/PageDown and Mod+Home/End move focus through 100,000 virtualized rows', async ({ page }) => {
    const grid = await openExample(page, '/features/virtualization', '100,000 rows × 49 columns');
    const rowCount = Number(await grid.getAttribute('aria-rowcount'));
    const colCount = Number(await grid.getAttribute('aria-colcount'));
    const firstRow = Number(await grid.locator('[role="row"][data-row-id]').first().getAttribute('aria-rowindex'));
    const size = await pageSize(grid);
    expect(size).toBeGreaterThan(3);

    await grid.locator(`[role="row"][aria-rowindex="${firstRow}"] [role="gridcell"][data-col-id="lastName"]`).click();
    await expectFocus(grid, firstRow, 'lastName');

    // Past the rendered window: the virtualizer scrolls and the new row's cell takes focus.
    await press(page, 'ArrowDown', 30);
    await expectFocus(grid, firstRow + 30, 'lastName');
    await expect(page.locator(':focus')).toBeInViewport();

    await press(page, 'PageDown');
    await expectFocus(grid, firstRow + 30 + size, 'lastName');
    await expect(page.locator(':focus')).toBeInViewport();
    await press(page, 'PageUp');
    await expectFocus(grid, firstRow + 30, 'lastName');

    // Columns are virtualized too: End reaches the last of the 49, off to the right.
    await press(page, 'End');
    await expectFocus(grid, firstRow + 30, colCount);
    await expect(page.locator(':focus')).toBeInViewport();
    await press(page, 'Home');
    await expectFocus(grid, firstRow + 30, 'firstName');

    await press(page, 'ControlOrMeta+End');
    await expectFocus(grid, rowCount, colCount);
    await expect(page.locator(':focus')).toBeInViewport();
    await press(page, 'ControlOrMeta+Home');
    await expectFocus(grid, firstRow, 'firstName');
    await expect(page.locator(':focus')).toBeInViewport();
  });

  test('the shortcuts dialog takes focus, keeps Tab inside, and gives focus back on Escape', async ({ page }) => {
    const grid = await openExample(page, '/features/virtualization', '100,000 rows × 49 columns');
    const firstRow = Number(await grid.locator('[role="row"][data-row-id]').first().getAttribute('aria-rowindex'));
    await grid.locator(`[role="row"][aria-rowindex="${firstRow + 1}"] [role="gridcell"][data-col-id="email"]`).click();
    await expectFocus(grid, firstRow + 1, 'email');

    await page.keyboard.press('Shift+Slash');
    const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
    await expect(dialog).toBeVisible();
    const close = dialog.getByRole('button', { name: 'Close' });
    await expect(close).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(close).toBeFocused();
    // Keys in the dialog stay there: the grid behind it doesn't move.
    await page.keyboard.press('ArrowDown');
    await expect(close).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expectFocus(grid, firstRow + 1, 'email');

    // From the toolbar button with the keyboard: focus goes back to the button.
    const button = exampleSection(page, '100,000 rows × 49 columns').getByRole('button', { name: 'Keyboard shortcuts', exact: true });
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(close).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(button).toBeFocused();
  });

  test('two grids on one page never answer each other’s keys', async ({ page }) => {
    await page.goto('/advanced/cell-editing');
    const one = exampleGrid(page, 'CellEditing');
    const two = exampleGrid(page, 'SpreadsheetEditing');
    await expect(one.getByRole('row').nth(2)).toBeVisible();
    await expect(two.getByRole('row').nth(2)).toBeVisible();
    const firstCell = (g: Locator) => g.locator('[role="row"][data-row-id]').first().locator('[role="gridcell"]:not([data-col-id^="__"])').first();
    const selectedIn = (g: Locator) => g.locator('[role="gridcell"][aria-selected="true"]').count();

    await firstCell(one).click();
    const oneFocus = await focusedCell(one);
    const oneSelected = await selectedIn(one);

    await two.scrollIntoViewIfNeeded();
    await firstCell(two).click();
    const start = await focusedCell(two);
    expect(start.inGrid).toBe(true);

    await page.keyboard.press('ArrowDown');
    await expectFocus(two, start.row + 1, start.col!);
    await page.keyboard.press('ControlOrMeta+A');
    await expect.poll(() => selectedIn(two)).toBeGreaterThan(1);
    // A grid-level shortcut: only the second grid's sidebar opens. ('?' would start an edit here: both grids are
    // editable, and typing on an editable cell edits it, as in React.)
    await page.keyboard.press('ControlOrMeta+B');
    const root = (g: Locator) => g.locator('xpath=ancestor::*[contains(@class, "dg-root")][1]');
    await expect(root(two).getByRole('complementary')).toHaveCount(1);
    await expect(root(one).getByRole('complementary')).toHaveCount(0);
    // The first grid kept its cell (the roving tab stop) and its selection.
    expect(await selectedIn(one)).toBe(oneSelected);
    await expect(one.locator('[role="gridcell"][tabindex="0"]')).toHaveAttribute('data-col-id', oneFocus.col!);
    expect(Number(await one.locator('[role="gridcell"][tabindex="0"]').locator('xpath=ancestor::*[@role="row"][1]').getAttribute('aria-rowindex'))).toBe(oneFocus.row);
  });
});
