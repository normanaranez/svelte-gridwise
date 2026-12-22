import { expect, test, type Page } from '@playwright/test';

// Spike S2: @dnd-kit/svelte 0.5 column drag keeps React's rules (6px threshold, Space lifts and Enter sorts,
// horizontal axis lock, sibling-only drops) with Svelte owning the DOM.
const header = (page: Page, id: string) => page.locator(`[data-header="${id}"]`);
const order = async (page: Page, group: string) =>
  page.locator(`[data-group="${group}"] [data-header]`).evaluateAll((els) => els.map((e) => e.getAttribute('data-header')));

async function drag(page: Page, from: string, dx: number, dy = 0) {
  const box = (await header(page, from).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(x + (dx * i) / 10, y + (dy * i) / 10);
  await page.mouse.up();
}

test.describe('column drag spike', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/spikes/column-dnd');
    await expect(header(page, 'Name')).toBeVisible();
    // Wait for hydration: the sortables register on the client.
    await page.waitForLoadState('networkidle');
  });

  test('a 4px move does not start a drag', async ({ page }) => {
    await drag(page, 'Name', 4);
    await expect(page.getByTestId('drops')).toHaveText('0');
    expect(await order(page, 'root')).toEqual(['Name', 'Age', 'City']);
  });

  test('a pointer drag past the threshold reorders by state', async ({ page }) => {
    const nameBox = (await header(page, 'Name').boundingBox())!;
    await drag(page, 'Name', nameBox.width * 2);
    await expect.poll(() => order(page, 'root')).toEqual(['Age', 'City', 'Name']);
  });

  test('Space lifts, an arrow moves and Space drops', async ({ page }) => {
    await header(page, 'Name').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');
    await expect.poll(() => order(page, 'root')).toEqual(['Age', 'Name', 'City']);
  });

  test('Enter sorts and does not lift', async ({ page }) => {
    await header(page, 'Name').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('sorted')).toHaveText('Name');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');
    await page.keyboard.press('Escape');
    expect(await order(page, 'root')).toEqual(['Name', 'Age', 'City']);
  });

  test('vertical movement is locked out', async ({ page }) => {
    // Straight down from Name onto the contact row: the axis lock keeps the drag on its own row.
    await drag(page, 'Name', 0, 80);
    expect(await order(page, 'root')).toEqual(['Name', 'Age', 'City']);
    expect(await order(page, 'contact')).toEqual(['Email', 'Phone']);
  });

  test('a column only drops on its siblings', async ({ page }) => {
    await header(page, 'Email').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Space');
    expect(await order(page, 'contact')).toEqual(['Email', 'Phone']);
    expect(await order(page, 'root')).toEqual(['Name', 'Age', 'City']);
  });

  test('OptimisticSortingPlugin moves Svelte-owned DOM nodes during a drag (why it stays off)', async ({ page }) => {
    await page.goto('/spikes/column-dnd?optimistic');
    await page.waitForLoadState('networkidle');
    const box = (await header(page, 'Name').boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(x + (box.width * 2 * i) / 10, y);
    // Mid-drag: the DOM order changed although Svelte's state did not.
    const domMid = await order(page, 'root');
    const stateMid = JSON.parse((await page.getByTestId('state').textContent()) ?? '{}').root;
    await page.mouse.up();
    test.info().annotations.push({ type: 'finding', description: `mid-drag DOM ${domMid} vs state ${stateMid}` });
    expect(stateMid).toEqual(['Name', 'Age', 'City']);
    expect(domMid).not.toEqual(stateMid);
  });
});
