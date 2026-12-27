// The API tables are generated from the library's types (scripts/generate-api.ts), so the docs can't drift from the
// code. src/generated/api.json is committed (typecheck runs before build in CI, as React's and Vue's are) and must
// match a fresh generation.
import { readFileSync } from 'node:fs';
import { generateApi, renderApi } from '../scripts/generate-api';
import type { ComingSoonEntry } from '../../../packages/datagrid/src/core/comingSoon';
import { soonMembers } from '../src/lib/apiSoon';

const api = generateApi();
const member = (of: string, name: string) => api[of]?.members.find((m) => m.name === name);

describe('generate-api', () => {
  it('documents DataGridProps.columns as required, with a description', () => {
    const columns = member('DataGridProps', 'columns');
    expect(columns).toBeDefined();
    expect(columns!.optional).toBe(false);
    expect(columns!.description.length).toBeGreaterThan(0);
  });

  it('reads defaults from @default', () => {
    expect(member('DataGridProps', 'height')?.defaultValue).toBe('480');
  });

  it('covers the ref, column meta and every interface React’s pages table', () => {
    expect(member('DataGridRef', 'openShortcuts')).toBeDefined();
    expect(member('GridColumnMeta', 'align')).toBeDefined();
    // Every <PropsTable of> on React's site (apps/docs/src/pages at aed373c).
    for (const of of [
      'CellEditorProps', 'CellEventParams', 'ContextMenuItem', 'ContextMenuParams', 'DataGridInstance', 'DataGridProps',
      'DataGridRef', 'ExportOptions', 'ExternalDataSource', 'FetchPageParams', 'FetchPageResult', 'GridActions',
      'GridColumnMeta', 'GridConfig', 'GridEditingApi', 'GridLocale', 'GridPaginationApi', 'GridTokens', 'GridView',
      'HotkeysOptions', 'NumberFilterValue', 'PaginationState', 'SidebarOptions', 'StorageAdapter', 'ToolbarControls',
    ]) {
      expect(api[of]?.members.length, of).toBeGreaterThan(0);
    }
  });

  it('marks deprecated members with their note', () => {
    expect(member('ToolbarControls', 'sidebarToggle')?.deprecated).toMatch(/Does nothing/);
    expect(member('ToolbarControls', 'search')?.deprecated).toBeUndefined();
  });

  it('lists the members an interface inherits', () => {
    expect(api.NumberFilterValue?.members.map((m) => m.name)).toEqual(['op', 'value', 'valueTo', 'kind', 'join', 'more']);
  });

  it('is deterministic, and the committed api.json is current', () => {
    expect(renderApi(generateApi())).toBe(renderApi(api));
    const committed = readFileSync(new URL('../src/generated/api.json', import.meta.url), 'utf8');
    expect(committed, 'run `pnpm --filter docs api`').toBe(renderApi(api));
  });
});

describe('soonMembers', () => {
  // The library's list is empty since the shortcuts dialog landed; its former entries stand in for the next ones.
  const sample: ComingSoonEntry[] = [
    { kind: 'prop', name: 'toolbarControls.shortcuts', used: () => true },
    { kind: 'prop', name: 'hotkeys.bindings.help', used: () => true },
    { kind: 'ref', name: 'openShortcuts' },
    { kind: 'meta', name: 'meta.headerAlign' },
  ];

  it('badges unfinished props, nested fields and ref methods on their own tables', () => {
    expect(soonMembers('DataGridRef', sample)).toEqual(['openShortcuts']);
    // toolbarControls.shortcuts → the `shortcuts` row of ToolbarControls.
    expect(soonMembers('ToolbarControls', sample)).toEqual(['shortcuts']);
    // hotkeys.bindings.help names a key of a Record, which no table lists.
    expect(soonMembers('HotkeysOptions', sample)).toEqual([]);
    expect(soonMembers('DataGridProps', sample)).toEqual([]);
    expect(soonMembers('GridColumnMeta', sample)).toEqual(['headerAlign']);
  });

  it('badges nothing today: the list is empty since the shortcuts dialog landed', () => {
    for (const of of ['DataGridRef', 'ToolbarControls', 'HotkeysOptions', 'DataGridProps', 'GridColumnMeta']) {
      expect(soonMembers(of), of).toEqual([]);
    }
  });
});
