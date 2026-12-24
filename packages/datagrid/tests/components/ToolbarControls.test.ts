// Twin of React's ToolbarControls.test.tsx. 'shows each control that is turned on' lands when the toolbar has its
// export and shortcuts buttons (Phase 4 groups 6 and 16); 'the export shortcut still opens the export menu…' with
// export (group 6).
import { render, screen, within } from '@testing-library/svelte';
import { DataGrid, type DataGridProps } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId: (r: Person) => r.id, ...props });

const toolbar = () => screen.getByRole('toolbar');

describe('toolbarControls', () => {
  it('shows only the search box by default', () => {
    renderGrid();
    const bar = within(toolbar());
    expect(bar.getByRole('searchbox')).toBeInTheDocument();
    expect(bar.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
    expect(bar.queryByRole('button', { name: 'Redo' })).not.toBeInTheDocument();
    expect(bar.queryByRole('combobox', { name: 'Density' })).not.toBeInTheDocument();
    expect(bar.queryByRole('button', { name: /Export/ })).not.toBeInTheDocument();
    expect(bar.queryByRole('button', { name: 'Keyboard shortcuts' })).not.toBeInTheDocument();
    expect(bar.queryByRole('button', { name: 'Toggle sidebar' })).not.toBeInTheDocument();
  });

  it('hides the search box when search is off', () => {
    renderGrid({ toolbarControls: { search: false, density: true } });
    const bar = within(toolbar());
    expect(bar.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(bar.getByRole('combobox', { name: 'Density' })).toBeInTheDocument();
  });

  it('the deprecated sidebarToggle adds no button: the sidebar has its own buttons', () => {
    renderGrid({ toolbarControls: { sidebarToggle: true } });
    expect(within(toolbar()).queryByRole('button', { name: 'Toggle sidebar' })).not.toBeInTheDocument();
  });
});
