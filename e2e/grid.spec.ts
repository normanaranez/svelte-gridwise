import { expect, test, type Locator } from '@playwright/test';
import { announcements, drag, exampleSection, header, leafOrder, openExample, recordAnnouncements } from './helpers';

// Twin of React's e2e/grid.spec.ts (all 17 tests, same names and assertions), plus Svelte-only RTL checks jsdom can't
// make (tests/components/Rtl.test.ts covers the logic): arrow keys moving real focus across the screen, a resize drag
// in RTL, and the column virtualizer scrolling to the start side; and the column drag announcements a screen reader hears.

const box = async (l: Locator) => (await l.boundingBox())!;
const cell = (grid: Locator, row: number, col: string) => grid.locator(`[role="row"][aria-rowindex="${row}"] [role="gridcell"][data-col-id="${col}"]`);
const focusedCol = (grid: Locator) => grid.evaluate((g) => (g.contains(document.activeElement) ? ((document.activeElement as HTMLElement).dataset.colId ?? null) : null));

test.beforeEach(async ({ page }) => {
  // Start each test with empty storage, but keep it across reloads within a test.
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('e2e-started')) {
      localStorage.clear();
      sessionStorage.setItem('e2e-started', '1');
    }
  });
});

test('sorts on header click and adds a secondary sort with shift', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  const lastName = header(grid, 'lastName');
  await lastName.click();
  await expect(lastName).toHaveAttribute('aria-sort', 'ascending');
  const first = await grid.locator('[role="gridcell"][data-col-id="lastName"]').first().textContent();
  expect(first).toBe('Allen');
  await lastName.click();
  await expect(lastName).toHaveAttribute('aria-sort', 'descending');
  await header(grid, 'firstName').click({ modifiers: ['Shift'] });
  await expect(header(grid, 'firstName')).toHaveAttribute('aria-sort', 'ascending');
  await expect(lastName).toHaveAttribute('aria-sort', 'descending');
});

test('sorts with Enter on a focused header', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  await header(grid, 'email').focus();
  await page.keyboard.press('Enter');
  await expect(header(grid, 'email')).toHaveAttribute('aria-sort', 'ascending');
});

test('drag moves a child among its siblings only', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  expect((await leafOrder(grid)).slice(0, 3)).toEqual(['firstName', 'lastName', 'email']);
  // Within the Name group: allowed.
  await drag(page, header(grid, 'lastName'), header(grid, 'firstName'), 0.1);
  await expect.poll(async () => (await leafOrder(grid)).slice(0, 2)).toEqual(['lastName', 'firstName']);
  // Out of the group, onto a top-level column: refused.
  await drag(page, header(grid, 'firstName'), header(grid, 'email'), 0.75);
  await page.waitForTimeout(200);
  expect((await leafOrder(grid)).slice(0, 3)).toEqual(['lastName', 'firstName', 'email']);
});

test('dragging a group moves all its children', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  await drag(page, header(grid, 'name'), header(grid, 'email'), 0.9);
  await expect.poll(async () => (await leafOrder(grid)).slice(0, 3)).toEqual(['email', 'firstName', 'lastName']);
});

test('locked column cannot be moved or passed', async ({ page }) => {
  const grid = await openExample(page, '/features/drag-and-drop', 'DragAndDrop');
  await drag(page, header(grid, 'email'), header(grid, 'id'), 0.1);
  await page.waitForTimeout(200);
  expect((await leafOrder(grid))[0]).toBe('id');
});

test('keyboard drag and drop', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  await header(grid, 'firstName').focus();
  // dnd-kit needs a frame between pick-up, move and drop.
  await page.keyboard.press('Space');
  await page.waitForTimeout(100);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(100);
  await page.keyboard.press('Space');
  await expect.poll(async () => (await leafOrder(grid)).slice(0, 2)).toEqual(['lastName', 'firstName']);
});

test('resizes a column by dragging its edge', async ({ page }) => {
  const grid = await openExample(page, '/features/resizing', 'Resizing');
  const email = header(grid, 'email');
  const before = (await email.boundingBox())!.width;
  const handle = email.getByRole('separator');
  const box = (await handle.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 80, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => (await email.boundingBox())!.width).toBeGreaterThan(before + 60);
});

test('pins a column from the header menu and it stays put on horizontal scroll', async ({ page }) => {
  const grid = await openExample(page, '/features/virtualization', '100,000 rows × 49 columns');
  const email = header(grid, 'email');
  await email.hover();
  await email.getByRole('button', { name: /menu/i }).click();
  await page.getByRole('menuitemcheckbox', { name: /pin left/i }).click();
  const x0 = (await email.boundingBox())!.x;
  await grid.evaluate((el) => (el.scrollLeft = 2000));
  await page.waitForTimeout(150);
  expect(Math.abs((await email.boundingBox())!.x - x0)).toBeLessThan(2);
  // Center columns are virtualized: columns scrolled into view are rendered, far ones are not.
  await expect(grid.locator('[data-col-id="m8"]').first()).toBeAttached();
  await expect(grid.locator('[data-col-id="m38"]')).toHaveCount(0);
});

test('global search filters rows', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  const section = exampleSection(page, 'GroupedColumns');
  await section.getByRole('searchbox').fill('Lamarr');
  await expect.poll(async () => grid.locator('[role="gridcell"][data-col-id="lastName"]').allTextContents()).toEqual(
    expect.arrayContaining(['Lamarr']),
  );
  const names = await grid.locator('[role="gridcell"][data-col-id="lastName"]').allTextContents();
  expect(names.every((n) => n === 'Lamarr')).toBe(true);
});

test('sums up the selected cells', async ({ page }) => {
  const grid = await openExample(page, '/features/cell-range', 'CellRange');
  const root = exampleSection(page, 'CellRange').locator('.dg-root');
  const summary = root.locator('.dg-selection-summary');
  const age = (row: number) => grid.locator(`[role="row"][data-index="${row}"] [role="gridcell"][data-col-id="age"]`);
  await age(0).click();
  await expect(summary).toHaveCount(0);
  await page.keyboard.press('Shift+ArrowDown');
  const sum = Number(await age(0).textContent()) + Number(await age(1).textContent());
  await expect(summary).toContainText(`Sum: ${sum}`);
  const box = (await summary.boundingBox())!;
  const bar = (await root.boundingBox())!;
  expect(box.height).toBeLessThan(24); // on one line
  expect(box.x + box.width).toBeLessThanOrEqual(bar.x + bar.width);
});

test('copies a cell range as TSV', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const grid = await openExample(page, '/features/cell-range', 'CellRange');
  const from = grid.locator('[role="row"][data-index="0"] [data-col-id="firstName"]');
  const to = grid.locator('[role="row"][data-index="1"] [data-col-id="lastName"]');
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  await page.mouse.move(a.x + 5, a.y + 5);
  await page.mouse.down();
  await page.mouse.move(b.x + 5, b.y + 5, { steps: 5 });
  await page.mouse.up();
  await expect(grid.locator('[data-range]')).toHaveCount(4);
  await page.keyboard.press('ControlOrMeta+C');
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text.trim().split(/\r?\n/)).toEqual(['First name\tLast name', 'Katherine\tLovelace', 'Hedy\tLiskov']);
});

test('exports CSV with grouped header rows', async ({ page }) => {
  await openExample(page, '/features/export', 'Export');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download CSV' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('people.csv');
  const stream = await file.createReadStream();
  const chunks: Buffer[] = [];
  for await (const c of stream) chunks.push(c as Buffer);
  const lines = Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
  expect(lines[0]).toContain('Name');
  expect(lines[1]).toContain('First name');
  expect(lines.length).toBeGreaterThan(1000);
});

test('persists layout across reloads', async ({ page }) => {
  const grid = await openExample(page, '/features/persistence', 'Persistence');
  // Click the label: the menu buttons cover the trailing half of this narrow column.
  await header(grid, 'age').click({ position: { x: 12, y: 12 } });
  await expect(header(grid, 'age')).toHaveAttribute('aria-sort', 'ascending');
  await page.waitForTimeout(500); // persistence is debounced
  await page.reload();
  const again = await openExample(page, '/features/persistence', 'Persistence');
  await expect(header(again, 'age')).toHaveAttribute('aria-sort', 'ascending');
});

test('undo restores the previous layout', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  await header(grid, 'email').click();
  await expect(header(grid, 'email')).toHaveAttribute('aria-sort', 'ascending');
  await page.keyboard.press('ControlOrMeta+Z');
  await expect(header(grid, 'email')).toHaveAttribute('aria-sort', 'none');
});

test('RTL puts start-pinned columns on the right', async ({ page }) => {
  const grid = await openExample(page, '/features/i18n-rtl', 'I18nRtl');
  const gridBox = (await grid.boundingBox())!;
  const first = (await header(grid, 'firstName').boundingBox())!;
  expect(first.x + first.width).toBeGreaterThan(gridBox.x + gridBox.width - 30);
});

test('infinite scroll loads more rows', async ({ page }) => {
  const grid = await openExample(page, '/features/infinite-scroll', 'InfiniteScroll');
  const section = exampleSection(page, 'InfiniteScroll');
  await expect(section.getByText(/100 of 100,000 rows/)).toBeVisible();
  await grid.evaluate((el) => (el.scrollTop = el.scrollHeight));
  await expect(section.getByText(/200 of 100,000 rows/)).toBeVisible({ timeout: 5000 });
});

test('sidebar hides a column', async ({ page }) => {
  const grid = await openExample(page, '/features/sidebar', 'Sidebar');
  const section = exampleSection(page, 'Sidebar');
  await section.getByRole('checkbox', { name: 'Email' }).uncheck();
  await expect(header(grid, 'email')).toHaveCount(0);
});

test('a column outside any header group spans both header rows with its label centred', async ({ page }) => {
  const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
  const rows = grid.locator('[role="rowgroup"][data-dg-sticky="top"] > [role="row"]');
  const top = (await rows.nth(0).boundingBox())!;
  const bottom = (await rows.nth(1).boundingBox())!;
  const cell = (await header(grid, 'email').boundingBox())!;
  expect(cell.y).toBeCloseTo(top.y, 0);
  expect(cell.y + cell.height).toBeCloseTo(bottom.y + bottom.height, 0);
  const label = (await header(grid, 'email').getByText('Email', { exact: true }).boundingBox())!;
  expect(Math.abs(label.y + label.height / 2 - (top.y + (bottom.y + bottom.height - top.y) / 2))).toBeLessThan(2);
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
    const handle = grid.getByRole('separator', { name: 'تغيير عرض Last name' });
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

test.describe('column drag announcements', () => {
  test('a keyboard move announces the pick-up, the column it is over and the drop', async ({ page }) => {
    await recordAnnouncements(page);
    const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
    await header(grid, 'firstName').focus();
    await page.keyboard.press('Space');
    await expect.poll(() => announcements(page, /column/)).toEqual(['Picked up column First name.']);
    await page.keyboard.press('ArrowRight');
    // Over announcements come at once, as in React (D49).
    await expect.poll(() => announcements(page, /column/)).toEqual(['Picked up column First name.', 'Column First name is over Last name.']);
    await page.keyboard.press('Space');
    await expect.poll(() => announcements(page, /column/)).toEqual([
      'Picked up column First name.',
      'Column First name is over Last name.',
      'Dropped column First name at Last name.',
    ]);
  });
});

// Svelte-only (Phase 7 audit): behaviours React has that its e2e doesn't drive.
test.describe('column drags across the grid', () => {
  test('a top-level column dropped on a pinned one moves into that pin zone', async ({ page }) => {
    const grid = await openExample(page, '/features/pinning', 'Pinning');
    await expect(grid.locator('.dg-pinned-start [role="columnheader"][data-col-id="email"]')).toHaveCount(0);
    await drag(page, header(grid, 'email'), header(grid, 'name'), 0.25);
    await expect(grid.locator('.dg-pinned-start [role="columnheader"][data-col-id="email"]')).toHaveCount(1);
    await expect.poll(async () => (await leafOrder(grid)).slice(0, 3)).toEqual(['email', 'firstName', 'lastName']);
  });

  test('Enter on a picked-up header drops it and sorts it, as in React', async ({ page }) => {
    const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
    await header(grid, 'firstName').focus();
    await page.keyboard.press('Space');
    await expect(header(grid, 'firstName')).toHaveCSS('opacity', '0.5');
    // No arrow key first: an arrow on a header also runs the grid's cell navigation (React's hotkeys see it before
    // dnd-kit does, as ours do), which moves focus to a cell, so a later Enter reaches the cell, in React too.
    await page.keyboard.press('Enter');
    await expect(header(grid, 'firstName')).toHaveCSS('opacity', '1');
    await expect(header(grid, 'firstName')).toHaveAttribute('aria-sort', 'ascending');
    expect((await leafOrder(grid)).slice(0, 2)).toEqual(['firstName', 'lastName']);
  });

  // Svelte-only (Phase 7 review): the header's own Enter handler and the drop-time sort both ran during a pointer drag,
  // so the sort flipped twice. React's header handler is the only one, and its pointer sensor ignores Enter.
  test('Enter during a pointer drag of a header sorts it once', async ({ page }) => {
    const grid = await openExample(page, '/features/grouped-columns', 'GroupedColumns');
    const first = header(grid, 'firstName');
    await first.scrollIntoViewIfNeeded();
    const box = (await first.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 12, box.y + box.height / 2, { steps: 4 });
    await expect(first).toHaveCSS('opacity', '0.5');
    await page.keyboard.press('Enter');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
    await expect(first).toHaveCSS('opacity', '1');
    await expect(first).toHaveAttribute('aria-sort', 'ascending');
  });

  test('the sidebar column tree reorders columns by pointer drag', async ({ page }) => {
    const grid = await openExample(page, '/features/sidebar', 'Sidebar');
    const aside = exampleSection(page, 'Sidebar').getByRole('complementary');
    // page.mouse works in viewport coordinates, and the sidebar starts below the fold.
    await aside.scrollIntoViewIfNeeded();
    await drag(page, aside.getByRole('button', { name: 'Move Email', exact: true }), aside.getByRole('button', { name: 'Move Name', exact: true }), 0.5);
    await expect.poll(async () => (await leafOrder(grid)).slice(0, 3)).toEqual(['email', 'firstName', 'lastName']);
  });
});

test('a ready-made language covers the toolbar, menus and row count', async ({ page }) => {
  await openExample(page, '/features/i18n-rtl', 'I18nRtl');
  const root = exampleSection(page, 'I18nRtl').locator('.dg-root');
  await expect(root.getByPlaceholder('ابحث في كل الأعمدة…')).toBeVisible();
  await expect(root.getByText('الصفوف: ٣٠٠ من ٣٠٠')).toBeVisible();
  await root.getByRole('button', { name: /^قائمة العمود/ }).first().click();
  await expect(page.getByRole('menuitemcheckbox', { name: 'فرز تصاعدي' })).toBeVisible();
  await expect(page.getByRole('menuitemcheckbox', { name: 'تثبيت في البداية' })).toBeVisible();
});
