// Svelte-only: DataGridThemeProvider on the server (React's ssr.test renders a themed grid through its props only;
// its twin is ssr.test.ts). The context is set while the component initialises, so the server HTML already carries
// the provider's theme, and the client's first render (same context, same props) produces the same root.
import { render } from 'svelte/server';
import { materialTheme } from '../../src';
import { themeToCssVars } from '../../src/theme/tokens';
import ThemedGrid from '../components/fixtures/ThemedGrid.svelte';

// Attribute values are HTML-escaped (a font list's quotes become &quot;).
const attr = (value: string) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
const rootTag = (html: string) => html.match(/<div[^>]*class="dg-root[^"]*"[^>]*>/)?.[0] ?? '';

describe('DataGridThemeProvider on the server', () => {
  it("renders a grid with the provider's theme, colour mode and every variable", () => {
    const html = render(ThemedGrid, { props: { theme: materialTheme, colorMode: 'dark' } }).body;
    const tag = rootTag(html);
    expect(tag).toContain('data-dg-mode="dark"');
    expect(tag).toContain('data-dg-theme="material"');
    expect(tag).toContain('data-dg-density="standard"');
    for (const [name, value] of Object.entries(themeToCssVars(materialTheme, 'dark', 'standard'))) {
      expect(tag, name).toContain(`${name}: ${attr(value)}`);
    }
    expect(html).toContain('role="grid"');
  });

  it("lets the grid's own props win on the server too", () => {
    const html = render(ThemedGrid, { props: { theme: materialTheme, colorMode: 'dark', grid: { colorMode: 'light' } } }).body;
    expect(rootTag(html)).toContain('data-dg-mode="light"');
    expect(rootTag(html)).toContain('data-dg-theme="material"');
  });
});
