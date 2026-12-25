import { expect, test } from '@playwright/test';

// Spike S5 (hydration half): a prerendered grid hydrates into exactly the DOM the server sent. Svelte 5 repairs a
// mismatch silently (no warning, even in dev), so the test compares the server HTML with the live DOM.
// The virtualizer spike is left out on purpose: its rows appear after mount, once the scroller is measured. For the same
// reason the docs pages are: their example grids render more rows on the server than fit and drop the extra ones once
// they measure themselves, so /spikes/hydration holds a grid whose rows and columns all fit.
const pages = ['/spikes/hydration', '/spikes/column-dnd'];

// Svelte's hydration markers are comments; drop them and whitespace between tags. dnd-kit's DOM layer sets these ARIA
// attributes when a sortable attaches, on the client only (React's useSortable renders its attributes on the server:
// a Phase 4 parity item, DECISIONS "Phase 1 spike results").
const DND_CLIENT_ATTRS = / aria-(roledescription|describedby|grabbed|disabled)="[^"]*"/g;
// Svelte's hydration also removes inputs' `value` attributes in an idle task, keeping the value as the property
// (`remove_input_defaults`), so those attributes are dropped here and the values compared on their own: the parsed
// server input's `value` property, which is its default (`on` for a checkbox) when the attribute is absent.
const INPUT_VALUE = /(<input\b[^>]*?) value="[^"]*"/g;
// ExampleFrame marks itself ready once the site's settings have started, after mount (it hides examples on a dark page
// until then, app.css); the provider's theme on the grid is compared as it is.
const FRAME_READY = / data-theme-ready="[^"]*"/g;
// The drag contexts' instructions and live region go into the grid's portal element after mount, as React's
// `@dnd-kit/core` renders its `Accessibility` only once mounted (D14), so the server never sends them.
const DND_ACCESSIBILITY = /<div[^>]* id="Dnd(DescribedBy|LiveRegion)-[^"]*"[^>]*>[^<]*<\/div>/g;
const normalize = (html: string) =>
  html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(DND_CLIENT_ATTRS, '')
    .replace(INPUT_VALUE, '$1')
    .replace(FRAME_READY, '')
    .replace(DND_ACCESSIBILITY, '')
    .replace(/>\s+</g, '><')
    .trim();

for (const path of pages) {
  test(`hydrates ${path} into the server-rendered DOM`, async ({ page, request }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const serverHtml = await (await request.get(path)).text();
    await page.goto(path);
    // The router only runs after hydration: hovering a link makes SvelteKit preload it, proving the page hydrated.
    const preload = page.waitForRequest((r) => r.url().includes('/_app/') && r.url().endsWith('.js'));
    await page.getByRole('navigation', { name: 'Documentation' }).getByRole('link', { name: 'Overview' }).hover();
    await preload;
    const server = await page.evaluate((html) => new DOMParser().parseFromString(html, 'text/html').querySelector('main')?.innerHTML ?? '', serverHtml);
    const live = await page.locator('main').innerHTML();
    expect(normalize(live)).toBe(normalize(server));
    // /spikes/hydration's grid is in ExampleFrame: the server rendered DataGridThemeProvider's theme and mode on it.
    if (path === '/spikes/hydration') expect(server).toMatch(/data-dg-mode="light" data-dg-theme="gridwise"/);
    const serverValues = await page.evaluate(
      (html) => [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('main input')].map((i) => (i as HTMLInputElement).value),
      serverHtml,
    );
    expect(await page.locator('main input').evaluateAll((els) => els.map((i) => (i as HTMLInputElement).value))).toEqual(serverValues);
    expect(errors).toEqual([]);
  });
}
