// Svelte-only: React covers the filter UI through the docs, e2e (filters in grid.spec) and the twins in
// DataGridBehaviour/NumberDateFilters/ApiRenames. These pin the parts a port can get wrong: the popover's portal,
// focus and closing (D9), Alt+ArrowDown, each editor's effect on the rows, the filter mark, the chips and the floating
// filter row.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { flushSync } from 'svelte';
import { DataGrid, type DataGridProps } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const getRowId = (r: Person) => r.id;
const renderGrid = (extra: Partial<DataGridProps<Person>> = {}) =>
  render(DataGrid<Person>, { columns: flatColumns, data: makePeople(8), getRowId, ...extra });
const headerOf = (id: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!;
const rowIds = () => [...document.querySelectorAll<HTMLElement>('[data-row-id]')].map((r) => r.dataset.rowId);
const root = () => document.querySelector<HTMLElement>('.dg-root')!;
/** Opens a header's filter and waits for the popover's second (rAF) focus, which would otherwise steal the keys. */
async function openFilter(name: string) {
  await userEvent.click(screen.getByRole('button', { name: `Filter ${name}` }));
  const dialog = await screen.findByRole('dialog', { name: `Filter ${name}` });
  await new Promise((r) => requestAnimationFrame(() => r(undefined)));
  return dialog;
}

describe('column filter popover', () => {
  it('opens inside the grid root, focuses its first control, and Escape closes it back to the button', async () => {
    renderGrid();
    const button = screen.getByRole('button', { name: 'Filter First name' });
    await userEvent.click(button);
    const dialog = await screen.findByRole('dialog', { name: 'Filter First name' });
    expect(button).toHaveAttribute('aria-expanded', 'true');
    // D9: portalled into the grid's own element, so the theme variables on the root apply.
    expect(root().contains(dialog)).toBe(true);
    expect(headerOf('firstName').contains(dialog)).toBe(false);
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() => expect(document.activeElement).toBe(button));
  });

  it('opening and closing leaves the portal empty and every header in place, even when the grid unmounts open', async () => {
    // portal.ts: Svelte removes a block by walking siblings, so a moved node must be its own block (D31).
    const { unmount } = renderGrid();
    const headers = () => document.querySelectorAll('[role="columnheader"]').length;
    const before = headers();
    for (const name of ['First name', 'Age', 'City']) {
      await userEvent.click(screen.getByRole('button', { name: `Filter ${name}` }));
      expect(screen.getAllByRole('dialog')).toHaveLength(1);
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(headers()).toBe(before);
    }
    await userEvent.click(screen.getByRole('button', { name: 'Filter Age' }));
    unmount();
    expect(document.body.querySelectorAll('[role="dialog"], .dg-root')).toHaveLength(0);
  });

  it('a pointer press outside closes it', async () => {
    renderGrid();
    await userEvent.click(screen.getByRole('button', { name: 'Filter First name' }));
    await screen.findByRole('dialog');
    await fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('Alt+ArrowDown on a header opens its filter', async () => {
    renderGrid();
    headerOf('lastName').focus();
    await fireEvent.keyDown(headerOf('lastName'), { key: 'ArrowDown', altKey: true });
    expect(await screen.findByRole('dialog', { name: 'Filter Last name' })).toBeInTheDocument();
  });

  it('Enter on the filter button does not reach the header, so the column is not sorted', async () => {
    renderGrid();
    const button = screen.getByRole('button', { name: 'Filter First name' });
    button.focus();
    await fireEvent.keyDown(button, { key: 'Enter', code: 'Enter' });
    expect(headerOf('firstName')).toHaveAttribute('aria-sort', 'none');
  });

  it('a text filter narrows the rows, marks the header and adds a chip; the chip removes it', async () => {
    renderGrid();
    const dialog = await openFilter('First name');
    // A text filter with no value is no filter (React's isFilterEmpty), so type first, then pick the operator.
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'First name Value' }), 'First3');
    await userEvent.selectOptions(within(dialog).getByRole('combobox', { name: 'First name Condition' }), 'equals');
    await waitFor(() => expect(rowIds()).toEqual(['3']));
    expect(within(headerOf('firstName')).getByRole('img', { name: 'Active filters' })).toBeInTheDocument();
    const chips = screen.getByRole('region', { name: 'Active filters' });
    expect(chips.textContent).toContain('First name');
    expect(chips.textContent).toContain('equals “First3”');
    await userEvent.click(within(chips).getByRole('button', { name: 'Clear filter First name' }));
    expect(rowIds()).toHaveLength(8);
    expect(screen.queryByRole('region', { name: 'Active filters' })).toBeNull();
  });

  it('the clear button in the popover removes the filter', async () => {
    renderGrid({ initialConfig: { columnFilters: [{ id: 'age', value: { kind: 'number', op: 'greaterThan', value: 25 } }] } });
    expect(rowIds()).toEqual(['7', '8']);
    await userEvent.click(screen.getByRole('button', { name: 'Filter Age' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Clear filter' }));
    expect(rowIds()).toHaveLength(8);
    expect(within(dialog).getByRole('button', { name: 'Clear filter' })).toBeDisabled();
  });

  it('a set filter lists the values, sorted, and unticking one hides its rows', async () => {
    renderGrid();
    await userEvent.click(screen.getByRole('button', { name: 'Filter City' }));
    const group = within(await screen.findByRole('dialog')).getByRole('group', { name: 'City' });
    const labels = within(group)
      .getAllByRole('checkbox')
      .map((c) => c.closest('label')!.textContent!.trim());
    expect(labels).toEqual(['(Select all)', 'Berlin', 'Lima', 'Paris', 'Tokyo']);
    await userEvent.click(within(group).getByRole('checkbox', { name: 'Paris' }));
    await waitFor(() => expect(rowIds()).toEqual(['2', '3', '4', '6', '7', '8']));
    expect(within(group).getByRole('checkbox', { name: '(Select all)' })).not.toBeChecked();
  });

  // Svelte-only (Phase 7 audit S1): React's controlled checkbox re-renders unticked when a click changes nothing; a
  // Svelte `checked={…}` whose value didn't change leaves the browser's toggle in place.
  it('"(Select all)" stays unticked when the search matches nothing and it is clicked', async () => {
    renderGrid();
    await userEvent.click(screen.getByRole('button', { name: 'Filter City' }));
    const dialog = await screen.findByRole('dialog');
    const group = within(dialog).getByRole('group', { name: 'City' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Search values/ }), 'zzz');
    const all = within(group).getByRole('checkbox', { name: '(Select all)' });
    expect(all).not.toBeChecked();
    await userEvent.click(all);
    expect(all).not.toBeChecked();
    expect(rowIds()).toHaveLength(8);
  });

  it('"Clear all filters" removes every filter and the search', async () => {
    renderGrid({
      initialConfig: {
        globalFilter: 'First',
        columnFilters: [{ id: 'city', value: { kind: 'set', values: ['Tokyo'] } }],
      },
    });
    const chips = screen.getByRole('region', { name: 'Active filters' });
    expect(chips.textContent).toContain('Search: “First”');
    expect(chips.textContent).toContain('Tokyo');
    await userEvent.click(within(chips).getByRole('button', { name: 'Clear all filters' }));
    expect(rowIds()).toHaveLength(8);
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });
});

describe('floating filters', () => {
  it('renders one cell per column under the headers, and typing filters after the debounce', async () => {
    renderGrid({ floatingFilters: true });
    const input = screen.getByRole('textbox', { name: 'Filter Last name' });
    await userEvent.type(input, 'Last4');
    await waitFor(() => expect(rowIds()).toEqual(['4']));
    expect(screen.getByRole('spinbutton', { name: 'Filter Age' })).toBeInTheDocument();
    // A set column opens its popover instead of an input (the header's own filter button has the same name).
    const filterRow = document.querySelector<HTMLElement>('[role="row"][aria-rowindex="2"]')!;
    await userEvent.click(within(filterRow).getByRole('button', { name: 'Filter City' }));
    expect(await screen.findByRole('dialog', { name: 'Filter City' })).toBeInTheDocument();
  });

  it('a number keeps the operator chosen in the popover', async () => {
    renderGrid({
      floatingFilters: true,
      initialConfig: { columnFilters: [{ id: 'age', value: { kind: 'number', op: 'greaterThan', value: 25 } }] },
    });
    const input = screen.getByRole('spinbutton', { name: 'Filter Age' });
    expect(input).toHaveValue(25);
    await userEvent.clear(input);
    await userEvent.type(input, '26');
    await waitFor(() => expect(rowIds()).toEqual(['8']));
  });
});

// Review findings (group 3): the typed text and the operator dropdown follow the committed filter, as React's
// controlled inputs do, and an open server set filter doesn't reload on its own ticks.
describe('inputs follow the committed filter', () => {
  it('the search box empties when the search is cleared from outside it, even back to the text it had before typing', async () => {
    const { component } = renderGrid();
    const box = screen.getByRole('searchbox');
    await userEvent.type(box, 'First3');
    await waitFor(() => expect(rowIds()).toEqual(['3']));
    const chips = screen.getByRole('region', { name: 'Active filters' });
    await userEvent.click(within(chips).getByRole('button', { name: 'Clear all filters' }));
    expect(rowIds()).toHaveLength(8);
    expect(box).toHaveValue('');
    // Typing again, then a search set from outside before the debounce: the outside value wins.
    await userEvent.type(box, 'ab');
    flushSync(() => component.setSearch('First5'));
    expect(box).toHaveValue('First5');
    await new Promise((r) => setTimeout(r, 400));
    expect(box).toHaveValue('First5');
    expect(rowIds()).toEqual(['5']);
  });

  it('a floating filter input empties when its filter is cleared elsewhere', async () => {
    renderGrid({ floatingFilters: true });
    const input = screen.getByRole('textbox', { name: 'Filter Last name' });
    await userEvent.type(input, 'Last4');
    await waitFor(() => expect(rowIds()).toEqual(['4']));
    const chips = screen.getByRole('region', { name: 'Active filters' });
    await userEvent.click(within(chips).getByRole('button', { name: 'Clear all filters' }));
    expect(rowIds()).toHaveLength(8);
    expect(input).toHaveValue('');
  });

  it('an operator picked before typing a value stays, and the value typed next uses it', async () => {
    renderGrid();
    const dialog = await openFilter('First name');
    const select = within(dialog).getByRole('combobox', { name: 'First name Condition' });
    await userEvent.selectOptions(select, 'equals');
    // The grid drops an empty filter (isFilterEmpty); the editor keeps the operator as a draft.
    expect(select).toHaveValue('equals');
    expect(rowIds()).toHaveLength(8);
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'First name Value' }), 'First4');
    expect(rowIds()).toEqual(['4']);
  });

  it('the number and date dropdowns keep the operator the same way', async () => {
    renderGrid({ columns: [...flatColumns, { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } }] });
    let dialog = await openFilter('Age');
    const num = within(dialog).getByRole('combobox', { name: 'Age Condition' });
    await userEvent.selectOptions(num, 'between');
    expect(num).toHaveValue('between');
    expect(within(dialog).getByRole('spinbutton', { name: 'Age To' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    dialog = await openFilter('Joined');
    const date = within(dialog).getByRole('combobox', { name: 'Joined Condition' });
    await userEvent.selectOptions(date, 'before');
    expect(date).toHaveValue('before');
  });
});

describe('server set filter', () => {
  // React's loader deps are the type, the column, the source, the row count and the other columns' filters, so a tick
  // that leaves the rows as they are (a `dataSource` whose app hasn't refetched yet) keeps the list. With `fetchPage`
  // the rows reset while the server refetches, which reloads it in React too.
  it('ticking a value in an open server set filter does not ask for the options again or drop focus', async () => {
    const getFilterOptions = vi.fn(async () => ['Berlin', 'Lima', 'Paris']);
    render(DataGrid<Person>, {
      columns: flatColumns,
      dataSource: {
        rows: makePeople(8),
        hasNextPage: false,
        isFetching: false,
        isLoading: false,
        error: null,
        fetchNextPage: () => undefined,
        retry: () => undefined,
      },
      getRowId,
      getFilterOptions,
    });
    const dialog = await openFilter('City');
    const paris = await within(dialog).findByRole('checkbox', { name: 'Paris' });
    expect(getFilterOptions).toHaveBeenCalledTimes(1);
    await userEvent.click(paris);
    await new Promise((r) => setTimeout(r, 50));
    expect(getFilterOptions).toHaveBeenCalledTimes(1);
    expect(paris.isConnected).toBe(true);
    expect(document.activeElement).toBe(paris);
    await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Lima' }));
    await new Promise((r) => setTimeout(r, 50));
    expect(getFilterOptions).toHaveBeenCalledTimes(1);
  });
});
