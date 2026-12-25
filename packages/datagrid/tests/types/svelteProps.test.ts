// Compile-time pins of the Svelte-native public types (DECISIONS D4, D5, Q1, Q2). `pnpm typecheck` fails if they drift;
// everything else in types.ts is React's, kept in step by the drift check.
import type { Component, ComponentProps, Snippet } from 'svelte';
import type { CellEditorProps, CellEventParams, ColorMode, DataGridProps, Density, GridColumnMeta, GridConfigInput, GridRow, ThemeInput, TreeDataCommonOptions } from '../../src';
import type { DataGridThemeProvider } from '../../src';

interface Item {
  id: string;
}
type P = DataGridProps<Item>;

test('emptyState and loadingState take a snippet or a plain string (Q2)', () => {
  expectTypeOf<P['emptyState']>().toEqualTypeOf<Snippet | string | undefined>();
  expectTypeOf<P['loadingState']>().toEqualTypeOf<Snippet | string | undefined>();
});

test("render props are snippets with React's arguments (D5)", () => {
  expectTypeOf<P['errorState']>().toEqualTypeOf<Snippet<[error: unknown, retry: () => void]> | undefined>();
  expectTypeOf<P['toolbar']>().toEqualTypeOf<Snippet<[defaultToolbar: Snippet]> | undefined>();
  expectTypeOf<P['renderDetail']>().toEqualTypeOf<Snippet<[row: GridRow<Item>]> | undefined>();
  type Label = NonNullable<TreeDataCommonOptions<Item>['column']>['renderLabel'];
  expectTypeOf<Label>().toEqualTypeOf<Snippet<[row: GridRow<Item>, label: string]> | undefined>();
});

test('a custom editor is a Svelte component taking CellEditorProps (D5)', () => {
  expectTypeOf<GridColumnMeta['editor']>().toEqualTypeOf<
    'text' | 'number' | 'select' | 'date' | 'checkbox' | Component<CellEditorProps> | undefined
  >();
});

test('mouse callbacks receive the DOM MouseEvent (D4)', () => {
  expectTypeOf<CellEventParams<Item>['event']>().toEqualTypeOf<MouseEvent>();
  expectTypeOf<P['onRowClick']>().toEqualTypeOf<((row: GridRow<Item>, event: MouseEvent) => void) | undefined>();
  expectTypeOf<P['onRowDoubleClick']>().toEqualTypeOf<((row: GridRow<Item>, event: MouseEvent) => void) | undefined>();
});

test("DataGridThemeProvider takes React's props, with a children snippet (D6)", () => {
  type Props = ComponentProps<typeof DataGridThemeProvider>;
  expectTypeOf<Props['theme']>().toEqualTypeOf<ThemeInput | undefined>();
  expectTypeOf<Props['colorMode']>().toEqualTypeOf<ColorMode | undefined>();
  expectTypeOf<Props['density']>().toEqualTypeOf<Density | undefined>();
  expectTypeOf<Props['children']>().toEqualTypeOf<Snippet>();
});

test('config is bindable, and its bound type is the config prop type (Q1)', () => {
  // `bind:config` itself compiles in tests/components/fixtures/BindConfigHost.svelte (svelte-check).
  type Bindings = NonNullable<import('../../src/DataGrid.svelte').default<Item>['$$bindings']>;
  expectTypeOf<Bindings>().toEqualTypeOf<'config'>();
  expectTypeOf<P['config']>().toEqualTypeOf<GridConfigInput | undefined>();
});

// FEATURE_PARITY §5.3 (Q6): React's <DataGrid> takes no className/style; the root is styled through `classNames.root`.
test('DataGrid props have no class or style passthrough (Q6)', () => {
  expectTypeOf<P>().not.toHaveProperty('class');
  expectTypeOf<P>().not.toHaveProperty('style');
  expectTypeOf<P>().not.toHaveProperty('className');
  expectTypeOf<NonNullable<P['classNames']>>().toHaveProperty('root');
});
