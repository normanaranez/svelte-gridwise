// Svelte-only: the sidebar's Columns and Filters panels. React checks these in its e2e specs (sidebar, column-tree);
// jsdom can check everything but dragging (e2e, Phase 6).
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps } from '../../src';
import { flatColumns, groupedColumns, makePeople, type Person } from '../fixtures';

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId: (r: Person) => r.id, initialConfig: { sidebarOpen: true }, ...props });
const aside = () => within(screen.getByRole('complementary'));
const headerLabels = () => screen.getAllByRole('columnheader').map((h) => h.getAttribute('data-col-id'));

describe('sidebar columns panel', () => {
  it('unticking a column hides it, ticking shows it again', async () => {
    const onConfigChange = vi.fn();
    renderGrid({ onConfigChange });
    const box = aside().getByRole('checkbox', { name: 'Show First name' });
    expect(box).toBeChecked();
    await fireEvent.click(box);
    expect(headerLabels()).not.toContain('firstName');
    expect(box).not.toBeChecked();
    expect(onConfigChange.mock.lastCall![0].columnVisibility).toMatchObject({ firstName: false });
    await fireEvent.click(box);
    expect(headerLabels()).toContain('firstName');
    expect(box).toBeChecked();
  });

  it('a group shows mixed while only some of its columns show, and toggles them all', async () => {
    renderGrid({ columns: groupedColumns });
    await fireEvent.click(aside().getByRole('checkbox', { name: 'Show First name' }));
    const group = aside().getByRole('checkbox', { name: 'Show Name' });
    expect(group).toHaveAttribute('aria-checked', 'mixed');
    expect((group as HTMLInputElement).indeterminate).toBe(true);
    await fireEvent.click(group);
    expect(group).toHaveAttribute('aria-checked', 'true');
    expect(headerLabels()).toEqual(expect.arrayContaining(['firstName', 'lastName']));
  });

  it('a column that cannot hide has a disabled box', () => {
    renderGrid({ columns: [{ ...flatColumns[0]!, meta: { hideable: false } }, ...flatColumns.slice(1)] });
    expect(aside().getByRole('checkbox', { name: 'Show First name' })).toBeDisabled();
  });

  it('the pin select pins and unpins a top-level column', async () => {
    renderGrid();
    const select = aside().getByRole('combobox', { name: 'Pin Age' }) as HTMLSelectElement;
    await fireEvent.change(select, { target: { value: 'left' } });
    await waitFor(() => expect(headerLabels()[0]).toBe('age'));
    expect(select.value).toBe('left');
    await fireEvent.change(select, { target: { value: '' } });
    await waitFor(() => expect(headerLabels()[0]).toBe('firstName'));
  });

  it('nested columns have no pin select (only top-level columns pin)', () => {
    renderGrid({ columns: groupedColumns });
    expect(aside().queryByRole('combobox', { name: 'Pin First name' })).toBeNull();
    expect(aside().getByRole('combobox', { name: 'Pin Name' })).toBeInTheDocument();
  });

  it('the alignment radios set cell alignment for a column and header alignment for a group', async () => {
    renderGrid({ columns: groupedColumns });
    const cellAlign = aside().getByRole('radiogroup', { name: 'Cell alignment First name' });
    await fireEvent.click(within(cellAlign).getByRole('radio', { name: 'Align right' }));
    expect(within(cellAlign).getByRole('radio', { name: 'Align right' })).toHaveAttribute('aria-checked', 'true');
    const firstCell = document.querySelector('[role="gridcell"][data-col-id="firstName"]')!;
    expect(firstCell.className).toContain('justify-end');
    const groupAlign = aside().getByRole('radiogroup', { name: 'Header alignment Name' });
    await fireEvent.click(within(groupAlign).getByRole('radio', { name: 'Align center' }));
    expect(within(groupAlign).getByRole('radio', { name: 'Align center' })).toHaveAttribute('aria-checked', 'true');
  });

  it('search keeps matching columns with their groups and turns dragging off', async () => {
    vi.useFakeTimers();
    try {
      renderGrid({ columns: groupedColumns });
      expect(aside().getByRole('button', { name: 'Move First name' })).not.toBeDisabled();
      await fireEvent.input(aside().getByRole('searchbox', { name: /Search columns/ }), { target: { value: 'last' } });
      await vi.advanceTimersByTimeAsync(250);
      const items = aside().getAllByRole('listitem').map((li) => li.getAttribute('aria-label'));
      expect(items).toEqual(['Name', 'Last name']);
      expect(aside().getByRole('button', { name: 'Move Last name' })).toBeDisabled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('Reset columns brings hidden columns back', async () => {
    renderGrid();
    await fireEvent.click(aside().getByRole('checkbox', { name: 'Show City' }));
    expect(headerLabels()).not.toContain('city');
    await fireEvent.click(aside().getByRole('button', { name: 'Reset columns' }));
    expect(headerLabels()).toContain('city');
  });

  it('position left puts the strip before the panel and the sidebar before the grid', () => {
    renderGrid({ sidebar: { position: 'left' } });
    const sidebar = screen.getByRole('complementary');
    expect(sidebar.firstElementChild).toHaveAttribute('role', 'tablist');
    expect(sidebar.compareDocumentPosition(screen.getByRole('grid')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('classNames.sidebar styles the sidebar', () => {
    renderGrid({ classNames: { sidebar: 'my-sidebar' } });
    expect(document.querySelector('[data-dg-sidebar]')).toHaveClass('my-sidebar');
  });
});

describe('openSidebar', () => {
  it('on a turned-off sidebar it stores nothing either', () => {
    const { component: ref } = renderGrid({ sidebar: { enabled: false }, initialConfig: {} });
    ref.openSidebar('columns');
    expect(ref.getConfig().sidebarOpen).toBe(false);
  });
});

describe('deprecated toolbarControls.sidebarToggle', () => {
  it('warns once that it does nothing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderGrid({ toolbarControls: { sidebarToggle: true } });
    renderGrid({ toolbarControls: { sidebarToggle: false } });
    const calls = warn.mock.calls.filter((c) => String(c[0]).includes('sidebarToggle'));
    expect(calls).toHaveLength(1);
    // React's text (`DataGrid.tsx`), with this library's prefix (D17). Phase 7 audit M4.
    expect(String(calls[0]![0])).toBe(
      '[svelte-gridwise] toolbarControls.sidebarToggle is deprecated and does nothing: the sidebar has its own buttons. Use ref.openSidebar() for your own control.',
    );
    warn.mockRestore();
  });
});

describe('sidebar filters panel', () => {
  it('lists every filterable column, opens the filtered ones and marks them', async () => {
    renderGrid({ sidebar: { filters: true, defaultTab: 'filters' }, initialConfig: { sidebarOpen: true, columnFilters: [{ id: 'age', value: { kind: 'number', op: 'greaterThan', value: 1 } }] } });
    const details = Array.from(document.querySelectorAll('[data-dg-sidebar] details'));
    expect(details.map((d) => d.querySelector('summary')?.textContent?.trim())).toEqual(['First name', 'Last name', 'Age', 'City']);
    const age = details[2] as HTMLDetailsElement;
    expect(age.open).toBe(true);
    expect(within(age.querySelector('summary')!).getByLabelText('Active filters')).toBeInTheDocument();
    expect((details[0] as HTMLDetailsElement).open).toBe(false);
  });

  it('says so when no column can filter', () => {
    renderGrid({ sidebar: { filters: true, defaultTab: 'filters' }, columns: flatColumns.map((c) => ({ ...c, enableColumnFilter: false })) });
    expect(aside().getByText('No filterable columns')).toBeInTheDocument();
  });
});
