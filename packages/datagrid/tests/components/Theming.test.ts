// Svelte-only: the grid's theming props end to end (FEATURE_PARITY "Theming", §4 variables, §5.3 root attributes).
// React checks the token maths in misc.test (twinned) and the root only through ssr.test; these check every variable
// and attribute on the rendered root, the densities and the rowHeight override.
import { render } from '@testing-library/svelte';
import { DataGrid, defaultDensity, defaultTheme, materialTheme, themes, type ColorMode, type DataGridProps, type Density, type GridTheme } from '../../src';
import { themeToCssVars, tokenVar } from '../../src/theme/tokens';
import { flatColumns, makePeople, type Person } from '../fixtures';

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId: (r: Person) => r.id, ...props });
const root = () => document.querySelector<HTMLElement>('.dg-root')!;
const dataRows = () => [...document.querySelectorAll<HTMLElement>('.dg-row[data-row-id]')];

// The documented variables (FEATURE_PARITY §4), listed by hand so a renamed or dropped token fails here.
const VARIABLES = [
  '--dg-bg', '--dg-header-bg', '--dg-header-text', '--dg-border', '--dg-row-hover', '--dg-row-selected', '--dg-row-stripe',
  '--dg-range-bg', '--dg-range-border', '--dg-text', '--dg-text-muted', '--dg-accent', '--dg-accent-text', '--dg-danger',
  '--dg-focus-ring', '--dg-menu-bg', '--dg-menu-shadow', '--dg-input-bg', '--dg-input-border', '--dg-overlay-bg',
  '--dg-skeleton', '--dg-pinned-shadow', '--dg-radius', '--dg-font', '--dg-font-size', '--dg-header-font-weight',
  '--dg-row-height', '--dg-header-height', '--dg-cell-px',
];

describe('theming', () => {
  it('the documented variables are exactly the tokens plus the density sizes', () => {
    expect([...Object.values(tokenVar), '--dg-row-height', '--dg-header-height', '--dg-cell-px'].sort()).toEqual([...VARIABLES].sort());
  });

  const presets = Object.entries(themes) as [string, GridTheme][];
  const modes: ColorMode[] = ['light', 'dark'];
  it.each(presets)('sets every --dg-* variable on the root for preset %s, in both colour modes', (_name, theme) => {
    for (const colorMode of modes) {
      const { unmount } = renderGrid({ theme, colorMode });
      const expected = themeToCssVars(theme, colorMode, 'standard');
      for (const name of VARIABLES) {
        // The browser normalises some values (shadows, fonts), so compare against what it makes of the token itself.
        const probe = document.createElement('div');
        probe.style.setProperty(name, expected[name]!);
        expect(root().style.getPropertyValue(name), `${name} (${colorMode})`).toBe(probe.style.getPropertyValue(name));
        expect(root().style.getPropertyValue(name), `${name} (${colorMode})`).not.toBe('');
      }
      expect(root()).toHaveAttribute('data-dg-mode', colorMode);
      expect(root()).toHaveAttribute('data-dg-theme', theme.name);
      unmount();
    }
  });

  it('a full theme object replaces the default; overrides with a base change only what they name', () => {
    const { unmount } = renderGrid({ theme: themes.antd });
    expect(root().style.getPropertyValue('--dg-accent')).toBe(themes.antd.light.accent);
    unmount();
    renderGrid({ theme: { base: materialTheme, name: 'custom', dark: { bg: '#000' } }, colorMode: 'dark' });
    expect(root()).toHaveAttribute('data-dg-theme', 'custom');
    expect(root().style.getPropertyValue('--dg-bg')).toBe('#000');
    expect(root().style.getPropertyValue('--dg-text')).toBe(materialTheme.dark.text);
  });

  it('overrides without a base apply over the default theme', () => {
    renderGrid({ theme: { light: { accent: 'hotpink' } } });
    expect(root()).toHaveAttribute('data-dg-theme', defaultTheme.name);
    expect(root().style.getPropertyValue('--dg-accent')).toBe('hotpink');
    expect(root().style.getPropertyValue('--dg-bg')).toBe(defaultTheme.light.bg);
  });

  const densities: Density[] = ['compact', 'standard', 'comfortable'];
  it.each(densities)('the %s density sets its sizes, its attribute and its row height', (density) => {
    renderGrid({ initialConfig: { density } });
    const d = defaultDensity[density];
    expect(root()).toHaveAttribute('data-dg-density', density);
    expect(root().style.getPropertyValue('--dg-row-height')).toBe(`${d.rowHeight}px`);
    expect(root().style.getPropertyValue('--dg-header-height')).toBe(`${d.headerHeight}px`);
    expect(root().style.getPropertyValue('--dg-cell-px')).toBe(`${d.cellPaddingX}px`);
    expect(dataRows().length).toBeGreaterThan(0);
    expect(dataRows().length).toBeGreaterThan(0);
    for (const row of dataRows()) expect(row.style.height).toBe(`${d.rowHeight}px`);
  });

  it("a theme's density sizes replace the default ones", () => {
    renderGrid({ theme: { density: { compact: { rowHeight: 24 } } }, initialConfig: { density: 'compact' } });
    expect(root().style.getPropertyValue('--dg-row-height')).toBe('24px');
    expect(dataRows().length).toBeGreaterThan(0);
    for (const row of dataRows()) expect(row.style.height).toBe('24px');
  });

  it("rowHeight overrides the density's row height for rows, as in React (the variable keeps the density's)", () => {
    renderGrid({ rowHeight: 50, initialConfig: { density: 'compact' } });
    expect(dataRows().length).toBeGreaterThan(0);
    for (const row of dataRows()) expect(row.style.height).toBe('50px');
    expect(root().style.getPropertyValue('--dg-row-height')).toBe(`${defaultDensity.compact.rowHeight}px`);
  });
});
