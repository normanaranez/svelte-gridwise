// Twin of React's ExternalControls.test.tsx. React's ref is the component `render` returns and `act` is `flushSync`.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import { DataGrid, type DataGridProps } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const people = makePeople(5);
const renderGrid = (props: Partial<DataGridProps<Person>> = {}) => {
  const utils = render(DataGrid<Person>, { columns: flatColumns, data: people, getRowId: (r: Person) => r.id, ...props });
  return { ref: utils.component, ...utils };
};
const panelTitle = () => document.querySelector('[data-dg-sidebar-title]')?.textContent;
const dataRows = () => screen.getAllByRole('row').filter((r) => r.hasAttribute('data-row-id'));

describe('external controls', () => {
  it('ref.setSearch filters the rows, and the toolbar search box shows the text', async () => {
    const { ref } = renderGrid();
    const name = people[2]!.firstName;
    flushSync(() => ref.setSearch(name));
    await waitFor(() => expect(dataRows().every((r) => r.textContent?.includes(name))).toBe(true));
    expect(dataRows().length).toBeLessThan(people.length);
    expect(within(screen.getByRole('toolbar')).getByRole('searchbox')).toHaveValue(name);
  });

  it('ref.openSidebar opens the given panel, and ref.closeSidebar closes it', () => {
    const { ref } = renderGrid({ sidebar: { tabs: ['columns', 'filters', 'views'] } });
    flushSync(() => ref.openSidebar('filters'));
    expect(screen.getByRole('complementary')).toBeInTheDocument();
    expect(panelTitle()).toBe('Filters');
    flushSync(() => ref.openSidebar('views'));
    expect(panelTitle()).toBe('Views');
    flushSync(() => ref.closeSidebar());
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });

  it('openSidebar() without a tab opens the last panel shown, and a tab the sidebar does not show opens the first', () => {
    const { ref } = renderGrid({ sidebar: { tabs: ['columns', 'filters'] } });
    flushSync(() => ref.openSidebar('filters'));
    flushSync(() => ref.closeSidebar());
    flushSync(() => ref.openSidebar());
    expect(panelTitle()).toBe('Filters');
    flushSync(() => ref.openSidebar('views'));
    expect(panelTitle()).toBe('Columns');
  });

  it('openSidebar does nothing when the sidebar is turned off', () => {
    const { ref } = renderGrid({ sidebar: { enabled: false } });
    flushSync(() => ref.openSidebar('columns'));
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });

  it('sidebar.buttons false hides the button strip; the panel still opens and its close button returns focus', async () => {
    const { ref } = renderGrid({
      sidebar: { buttons: false, tabs: ['columns', 'filters'] },
    });
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();
    flushSync(() => ref.openSidebar('filters'));
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    const panel = screen.getByRole('complementary');
    expect(panelTitle()).toBe('Filters');
    await fireEvent.click(within(panel).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it('ref.openShortcuts opens the keyboard shortcuts dialog without a toolbar', () => {
    const { ref } = renderGrid({ showToolbar: false });
    flushSync(() => ref.openShortcuts());
    expect(screen.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeInTheDocument();
  });

  it('ref.views saves the layout as a view, lists it and applies it', () => {
    const { ref } = renderGrid({ showToolbar: false });
    flushSync(() => ref.setConfig({ sorting: [{ id: 'age', desc: true }] }));
    flushSync(() => ref.views.saveAsNew('Oldest first'));
    const view = ref.views.state.views.find((v) => v.name === 'Oldest first');
    expect(view).toBeDefined();
    expect(ref.views.activeView?.name).toBe('Oldest first');
    flushSync(() => ref.setConfig({ sorting: [] }));
    expect(ref.views.modified).toBe(true);
    flushSync(() => ref.views.apply(view!.id));
    expect(ref.getConfig().sorting).toEqual([{ id: 'age', desc: true }]);
  });

  it('ref.views is live: a held views object shows a change as soon as the action returns', () => {
    const { ref } = renderGrid({ showToolbar: false });
    const views = ref.views;
    views.saveAsNew('Mine');
    expect(views.state.views.map((v) => v.name)).toEqual(['Mine']);
    expect(views.activeView?.name).toBe('Mine');
  });
});
