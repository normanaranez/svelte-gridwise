// Svelte-only: `exportData` called from an app's own `$effect` must not subscribe that effect to what the export reads
// (values, formatters, labels). React's callback never subscribes anything; here a subscribed effect would export again
// whenever a formatter's input changed.
import { render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DataGrid, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
}

beforeEach(() => {
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:x') });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

it('an app effect that calls exportData runs once, whatever the formatters read', () => {
  let suffix = $state('!');
  const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name', meta: { valueFormatter: (v) => `${String(v)}${suffix}` } }];
  const { component: ref } = render(DataGrid<Item>, { columns, data: [{ id: 'a', name: 'Ada' }], getRowId: (r: Item) => r.id });
  let runs = 0;
  const stop = $effect.root(() => {
    $effect(() => {
      runs++;
      void ref.exportData({ format: 'csv' });
    });
  });
  flushSync();
  expect(runs).toBe(1);
  suffix = '?';
  flushSync();
  expect(runs).toBe(1);
  stop();
});
