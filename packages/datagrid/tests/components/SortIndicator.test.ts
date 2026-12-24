// Svelte-only: React shows the sort indicator without a unit test (sorting docs and e2e). Arrow for the direction,
// a priority badge (1-based) only while more than one column is sorted, nothing for an unsorted column.
import { fireEvent, render } from '@testing-library/svelte';
import { DataGrid } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const headerOf = (id: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!;
const indicator = (id: string) => headerOf(id).querySelector<HTMLElement>('span.text-dg-accent[aria-hidden="true"]');
const arrow = (id: string) => indicator(id)?.querySelector('path')?.getAttribute('d');
const UP = 'M8 13V3M4 7l4-4 4 4';
const DOWN = 'M8 3v10M4 9l4 4 4-4';

describe('sort indicator', () => {
  it('shows an up arrow, then a down arrow, then nothing', async () => {
    render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId: (r: Person) => r.id });
    expect(indicator('lastName')).toBeNull();
    await fireEvent.click(headerOf('lastName'));
    expect(arrow('lastName')).toBe(UP);
    await fireEvent.click(headerOf('lastName'));
    expect(arrow('lastName')).toBe(DOWN);
    await fireEvent.click(headerOf('lastName'));
    expect(indicator('lastName')).toBeNull();
  });

  it('numbers the sorted columns only in a multi-sort', async () => {
    render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId: (r: Person) => r.id });
    await fireEvent.keyDown(headerOf('city'), { key: 'Enter' });
    expect(indicator('city')?.textContent?.trim()).toBe('');
    await fireEvent.keyDown(headerOf('lastName'), { key: 'Enter', shiftKey: true });
    expect(indicator('city')?.textContent?.trim()).toBe('1');
    expect(indicator('lastName')?.textContent?.trim()).toBe('2');
  });
});
