// @tanstack/svelte-table 9.3.5 keeps the table options in a deep `$state`, so a plain data array (and the rows in it)
// reaches TanStack as Svelte proxies, not the app's own objects. The grid hands TanStack its data, columns and state
// in containers Svelte doesn't proxy (`core/raw.ts`), so rows keep their identity (D15).
import { flushSync } from 'svelte';
import { render } from '@testing-library/svelte';
import { createTable, tableFeatures, rowExpandingFeature, type RowData } from '@tanstack/svelte-table';
import { rawArray, rawRecord } from '../../src/core/raw';
import RenderHookHost from '../RenderHookHost.svelte';

interface Item {
  id: string;
  children?: Item[];
}

function withTable<T extends RowData>(make: () => ReturnType<typeof createTable<typeof features, T>>) {
  let table!: ReturnType<typeof createTable<typeof features, T>>;
  render(RenderHookHost, { props: { run: () => void (table = make()) } });
  flushSync();
  return table;
}
const features = tableFeatures({ rowExpandingFeature });

describe('svelte-table options and row identity (D15)', () => {
  const child: Item = { id: 'c' };
  const rows: Item[] = [{ id: 'a', children: [child] }];

  it('proxies the rows of a plain data array', () => {
    const table = withTable<Item>(() => createTable({ features, columns: [], data: rows, getRowId: (r) => r.id }));
    expect(table.getRowModel().rows[0]?.original).not.toBe(rows[0]);
  });

  it('keeps the rows of a raw array as the app passed them, also in getSubRows', () => {
    const seen: Item[] = [];
    const table = withTable<Item>(() =>
      createTable({
        features,
        columns: rawArray([]),
        data: rawArray(rows),
        getRowId: (r) => r.id,
        getSubRows: (r) => {
          seen.push(r);
          return r.children;
        },
        state: rawRecord({}),
      }),
    );
    expect(table.getRowModel().rows[0]?.original).toBe(rows[0]);
    expect(table.getRowModel().rows[0]?.subRows[0]?.original).toBe(child);
    expect(seen[0]).toBe(rows[0]);
  });
});
