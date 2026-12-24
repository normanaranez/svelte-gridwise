// Svelte-only: React checks pinned columns in e2e (grid.spec) and through columnTree/columns unit tests. jsdom checks
// that pinned headers and cells sit in the sticky start/end regions, sized to their columns, and follow the config.
import { render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { DataGrid, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  a: string;
  b: string;
  c: string;
}
const data: Item[] = [{ id: '1', a: 'A1', b: 'B1', c: 'C1' }];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'a', header: 'A', size: 120 },
  { accessorKey: 'b', header: 'B', size: 150 },
  { accessorKey: 'c', header: 'C', size: 90 },
];
const headerOf = (id: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!;
const cellOf = (id: string) => document.querySelector<HTMLElement>(`[role="gridcell"][data-col-id="${id}"]`)!;
const region = (el: HTMLElement) => (el.closest('.dg-pinned-start') ? 'start' : el.closest('.dg-pinned-end') ? 'end' : 'center');

describe('column pinning', () => {
  it('pinned headers and cells render in the sticky start and end regions, sized to their columns', () => {
    render(DataGrid<Item>, {
      columns,
      data,
      getRowId: (r: Item) => r.id,
      initialConfig: { columnPinning: { left: ['c'], right: ['a'] } },
    });
    expect([region(headerOf('c')), region(cellOf('c'))]).toEqual(['start', 'start']);
    expect([region(headerOf('a')), region(cellOf('a'))]).toEqual(['end', 'end']);
    expect([region(headerOf('b')), region(cellOf('b'))]).toEqual(['center', 'center']);
    const start = headerOf('c').closest<HTMLElement>('.dg-pinned-start')!;
    const end = headerOf('a').closest<HTMLElement>('.dg-pinned-end')!;
    expect(start.className).toContain('sticky start-0');
    expect(end.className).toContain('sticky end-0');
    expect(start.style.width).toBe('90px');
    expect(end.style.width).toBe('120px');
  });

  it('unpinned grids render no pinned regions, and pinning later moves the column', () => {
    const { component } = render(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id });
    expect(document.querySelector('.dg-pinned-start, .dg-pinned-end')).toBeNull();
    flushSync(() => component.setConfig({ columnPinning: { left: ['b'], right: [] } }));
    expect(region(headerOf('b'))).toBe('start');
    expect(region(cellOf('b'))).toBe('start');
    expect(document.querySelector('.dg-pinned-end')).toBeNull();
  });
});
