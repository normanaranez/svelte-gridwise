// Twin of React's NumberDateFilters.test.tsx. React's ref is the component `render` returns and `act` is `flushSync`.
import { render, screen, within } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { DataGrid, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  age: number | null;
  joined: string | null;
}
const data: Item[] = [
  { id: 'a', age: 30, joined: '2024-01-02' },
  { id: 'b', age: null, joined: null },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
];
const options = (select: HTMLElement) => within(select).getAllByRole('option').map((o) => (o as HTMLOptionElement).value);
const getRowId = (r: Item) => r.id;

test('the number filter offers long operator names and notBlank, and shows an old saved op by its new name', async () => {
  const ref = render(DataGrid<Item>, { columns, data, getRowId, height: 300 }).component;
  // A config saved before 0.6 (no schemaVersion, short op) is upgraded on import.
  flushSync(() => ref.importConfig(JSON.stringify({ columnFilters: [{ id: 'age', value: { kind: 'number', op: 'gte', value: 10 } }] })));
  await userEvent.click(screen.getByRole('button', { name: 'Filter Age' }));
  const select = await screen.findByRole('combobox', { name: 'Age Condition' });
  expect(options(select)).toEqual(['equals', 'notEquals', 'lessThan', 'lessThanOrEqual', 'greaterThan', 'greaterThanOrEqual', 'between', 'blank', 'notBlank']);
  expect(select).toHaveValue('greaterThanOrEqual');
});

test('the date filter offers blank and notBlank', async () => {
  render(DataGrid<Item>, { columns, data, getRowId, height: 300 });
  await userEvent.click(screen.getByRole('button', { name: 'Filter Joined' }));
  const select = await screen.findByRole('combobox', { name: 'Joined Condition' });
  expect(options(select)).toContain('blank');
  expect(options(select)).toContain('notBlank');
});

test('a config saved before 0.6 still filters when passed back as initialConfig or through ref.setConfig', () => {
  // Saved from onConfigChange in 0.5: no schemaVersion, short op.
  const saved = { columnFilters: [{ id: 'age', value: { kind: 'number', op: 'gte', value: 30 } }] } as never;
  const people: Item[] = [
    { id: 'old', age: 40, joined: null },
    { id: 'young', age: 10, joined: null },
  ];
  const shown = () => [...document.querySelectorAll('[role="row"][data-row-id]')].map((r) => r.getAttribute('data-row-id'));
  const { unmount } = render(DataGrid<Item>, { columns, data: people, getRowId, height: 300, initialConfig: saved });
  expect(shown()).toEqual(['old']);
  unmount();
  const ref = render(DataGrid<Item>, { columns, data: people, getRowId, height: 300 }).component;
  flushSync(() => ref.setConfig(saved));
  expect(shown()).toEqual(['old']);
});
