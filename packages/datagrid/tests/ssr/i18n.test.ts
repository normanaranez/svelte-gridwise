// @vitest-environment node
// Svelte-only: React's ssr.test.tsx renders an RTL grid (twinned in ssr.test.ts); these also render a localized one, so
// the server HTML a page hydrates already carries the app's strings, number formats and direction.
import { render } from 'svelte/server';
import { DataGrid, type GridColumnDef, type GridLocale } from '../../src';
import { makePeople, type Person } from '../fixtures';

const getRowId = (r: Person) => r.id;
const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
];
const ar: Partial<GridLocale> = {
  code: 'de-DE',
  grid: 'شبكة البيانات',
  searchPlaceholder: 'ابحث في كل الأعمدة…',
  columnMenu: (c) => `قائمة ${c}`,
  rowsCount: (shown) => `${shown} صف`,
};

describe('server rendering: i18n and RTL', () => {
  it('renders a localized RTL grid: strings, accessible names, number format and dir', () => {
    const data = makePeople(3).map((p, i) => (i === 0 ? { ...p, age: 1234.5 } : p));
    const html = render(DataGrid<Person>, { props: { columns, data, getRowId, height: 400, dir: 'rtl', locale: ar } }).body;
    expect(html).toContain('dir="rtl"');
    // The grid and its toolbar are both named from `grid`, as in React.
    expect(html.match(/<[^>]*role="grid"[^>]*>/)?.[0]).toContain('aria-label="شبكة البيانات"');
    expect(html.match(/<[^>]*role="toolbar"[^>]*>/)?.[0]).toContain('aria-label="شبكة البيانات"');
    expect(html).toContain('placeholder="ابحث في كل الأعمدة…"');
    expect(html).toContain('aria-label="قائمة Age"');
    expect(html).toContain('3 صف');
    expect(html).toContain('1.234,5');
  });

  it('leaves dir out of the server HTML when it is not set', () => {
    const html = render(DataGrid<Person>, { props: { columns, data: makePeople(2), getRowId } }).body;
    expect(html).not.toMatch(/\sdir=/);
  });
});
