// Compile-time pins of the Svelte-native public types (DECISIONS D4, D5, Q2). `pnpm typecheck` fails if they drift;
// everything else in types.ts is React's, kept in step by the drift check.
import type { Component, Snippet } from 'svelte';
import type { CellEditorProps, CellEventParams, DataGridProps, GridColumnMeta, GridRow, TreeDataCommonOptions } from '../../src';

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
