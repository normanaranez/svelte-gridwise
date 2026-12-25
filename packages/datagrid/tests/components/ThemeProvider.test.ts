// Svelte-only (Vue's file name): React covers its provider through the SSR test only. These pin the provider, the
// grid's precedence over it, nesting and reactivity through the grid's root attributes and variables (D6).
import { render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { defaultTheme, materialTheme, shadcnTheme } from '../../src';
import ThemedGrid from './fixtures/ThemedGrid.svelte';
import NestedThemes from './fixtures/NestedThemes.svelte';
import ThemeSwitcher from './fixtures/ThemeSwitcher.svelte';

const root = (container: HTMLElement = document.body) => container.querySelector<HTMLElement>('.dg-root')!;
const cssVar = (el: HTMLElement, name: string) => el.style.getPropertyValue(name);

describe('DataGridThemeProvider', () => {
  it('grids below the provider take its theme and color mode', () => {
    render(ThemedGrid, { theme: materialTheme, colorMode: 'dark' });
    expect(root()).toHaveAttribute('data-dg-mode', 'dark');
    expect(root()).toHaveAttribute('data-dg-theme', 'material');
    expect(cssVar(root(), '--dg-bg')).toBe(materialTheme.dark.bg);
    expect(cssVar(root(), '--dg-accent')).toBe(materialTheme.dark.accent);
  });

  it("a grid's own theme and colorMode props win over the provider", () => {
    render(ThemedGrid, { theme: materialTheme, colorMode: 'dark', grid: { theme: shadcnTheme, colorMode: 'light' } });
    expect(root()).toHaveAttribute('data-dg-mode', 'light');
    expect(root()).toHaveAttribute('data-dg-theme', 'shadcn');
    expect(cssVar(root(), '--dg-bg')).toBe(shadcnTheme.light.bg);
  });

  it('applies theme overrides on top of their base', () => {
    render(ThemedGrid, { theme: { base: materialTheme, name: 'brand', light: { accent: '#123456' } } });
    expect(root()).toHaveAttribute('data-dg-theme', 'brand');
    expect(cssVar(root(), '--dg-accent')).toBe('#123456');
    expect(cssVar(root(), '--dg-bg')).toBe(materialTheme.light.bg);
  });

  it('the nearest provider wins and replaces the outer one, as a React context does (no merging)', () => {
    render(NestedThemes, { inner: { colorMode: 'light' } });
    const outer = root(screen.getByTestId('outer'));
    const inner = root(screen.getByTestId('inner'));
    expect(outer).toHaveAttribute('data-dg-mode', 'dark');
    expect(outer).toHaveAttribute('data-dg-theme', 'material');
    expect(inner).toHaveAttribute('data-dg-mode', 'light');
    // The inner provider sets no theme, so its grid falls back to the default theme, not the outer material one.
    expect(inner).toHaveAttribute('data-dg-theme', defaultTheme.name);
  });

  it('an inner provider without a color mode leaves its grids light, not the outer mode', () => {
    render(NestedThemes, { inner: {} });
    expect(within(screen.getByTestId('inner')).getByRole('grid').closest('.dg-root')).toHaveAttribute('data-dg-mode', 'light');
  });

  it("follows the provider's props when they change", async () => {
    render(ThemeSwitcher);
    expect(root()).toHaveAttribute('data-dg-mode', 'light');
    expect(root()).toHaveAttribute('data-dg-theme', 'default');
    await userEvent.click(screen.getByRole('button', { name: 'Toggle mode' }));
    expect(root()).toHaveAttribute('data-dg-mode', 'dark');
    expect(cssVar(root(), '--dg-bg')).toBe(defaultTheme.dark.bg);
    await userEvent.click(screen.getByRole('button', { name: 'Material' }));
    expect(root()).toHaveAttribute('data-dg-theme', 'material');
    expect(cssVar(root(), '--dg-bg')).toBe(materialTheme.dark.bg);
    await userEvent.click(screen.getByRole('button', { name: 'No theme' }));
    expect(root()).toHaveAttribute('data-dg-theme', 'default');
    await userEvent.click(screen.getByRole('button', { name: 'Toggle mode' }));
    expect(root()).toHaveAttribute('data-dg-mode', 'light');
    expect(cssVar(root(), '--dg-bg')).toBe(defaultTheme.light.bg);
  });

  it('without a provider the grid is light, default and standard', () => {
    render(ThemedGrid, {});
    expect(root()).toHaveAttribute('data-dg-mode', 'light');
    expect(root()).toHaveAttribute('data-dg-theme', 'default');
    expect(root()).toHaveAttribute('data-dg-density', 'standard');
  });

  // React reads `config.density ?? provider.density`, and the grid's config always has a density ('standard' unless
  // `initialConfig` sets one), so the provider's density never shows. Kept as React has it (DECISIONS: Vue's
  // "starting density" fix is not ported).
  it("the provider's density is shadowed by the grid's config density, as in React", () => {
    render(ThemedGrid, { density: 'compact' });
    expect(root()).toHaveAttribute('data-dg-density', 'standard');
  });
});
