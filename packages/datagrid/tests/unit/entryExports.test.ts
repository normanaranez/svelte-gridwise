// Svelte-only (0.1.0 audit, D18): the headless entry's runtime keys, and the theme and filter value types reachable
// from the main entry. React's publicSurface twin pins the main entry's keys.
import { expect, expectTypeOf, test } from 'vitest';
import * as main from '../../src';
import * as headless from '../../src/headless';
import type {
  ColumnFilterValue,
  DateFilterValue,
  DensityTokens,
  GridTokens,
  NumberFilterValue,
  SetFilterValue,
  TextFilterValue,
  ThemeName,
  ThemeOverrides,
} from '../../src';

test('the headless entry exports the documented runtime API', () => {
  expect(Object.keys(headless).sort()).toEqual(
    [
      'createDataGrid', 'matchFilter', 'matchText', 'matchNumber', 'matchDate', 'matchSet', 'matchGlobal', 'normalizeFilter',
      'isColumnFilterValue', 'isFilterEmpty', 'toDayKey', 'toText',
      'isRowSelected', 'toggleRow', 'setRowsSelected', 'selectAllAcrossPages', 'countSelected', 'toTsv', 'parseTsv',
      'toCsv', 'configsEqual', 'CONFIG_VERSION', 'localStorageAdapter', 'sessionStorageAdapter', 'noopStorageAdapter',
      'memoryStorageAdapter', 'ar', 'de', 'en', 'es', 'fr', 'ja', 'TREE_COLUMN_ID',
    ].sort(),
  );
});

test('the theme and filter value types are importable from the main entry', () => {
  const overrides: ThemeOverrides = { name: 'mine', light: { accent: '#123456' }, density: { compact: { rowHeight: 24 } } };
  const tokens: Partial<GridTokens> = overrides.light ?? {};
  const density: Partial<DensityTokens> = overrides.density?.compact ?? {};
  const name: ThemeName = 'material';
  const values: ColumnFilterValue[] = [
    { kind: 'text', op: 'contains', value: 'a' } satisfies TextFilterValue,
    { kind: 'number', op: 'greaterThan', value: 1 } satisfies NumberFilterValue,
    { kind: 'date', op: 'before', value: '2026-01-01' } satisfies DateFilterValue,
    { kind: 'set', values: ['x'] } satisfies SetFilterValue,
  ];
  expect([tokens.accent, density.rowHeight, name, values.length]).toEqual(['#123456', 24, 'material', 4]);
  expectTypeOf<ThemeName>().toEqualTypeOf<keyof typeof main.themes>();
});
