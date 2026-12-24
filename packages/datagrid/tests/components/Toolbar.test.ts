// Svelte-only: React covers these through the docs and visual snapshots. They pin the `toolbar` snippet (React's
// render prop, which gets the built-in toolbar), `showToolbar`, and the undo/redo and density controls.
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { DataGrid, type DataGridProps } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';
import ToolbarWrap from './fixtures/ToolbarWrap.svelte';

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId: (r: Person) => r.id, ...props });
const density = () => document.querySelector<HTMLElement>('[data-dg-density]')!.dataset.dgDensity;

describe('toolbar', () => {
  it('showToolbar={false} renders no toolbar', () => {
    renderGrid({ showToolbar: false });
    expect(screen.queryByRole('toolbar')).toBeNull();
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('classNames.toolbar lands on the toolbar', () => {
    renderGrid({ classNames: { toolbar: 'app-toolbar' } });
    expect(screen.getByRole('toolbar')).toHaveClass('app-toolbar');
  });

  it('the toolbar snippet gets the built-in toolbar to wrap', () => {
    render(ToolbarWrap);
    const wrap = screen.getByTestId('app-toolbar');
    expect(within(wrap).getByRole('button', { name: 'App action' })).toBeInTheDocument();
    expect(within(wrap).getByRole('toolbar')).toBeInTheDocument();
    expect(screen.getAllByRole('toolbar')).toHaveLength(1);
  });

  it('with showToolbar={false} the toolbar snippet gets an empty default toolbar', () => {
    // React passes `null` as `defaultToolbar` then; the app's own parts still render.
    render(ToolbarWrap, { showToolbar: false });
    expect(within(screen.getByTestId('app-toolbar')).getByRole('button', { name: 'App action' })).toBeInTheDocument();
    expect(screen.queryByRole('toolbar')).toBeNull();
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('the density select changes the density, and undo/redo step back and forth', async () => {
    const onConfigChange = vi.fn();
    renderGrid({ toolbarControls: { density: true, undoRedo: true }, onConfigChange });
    const bar = within(screen.getByRole('toolbar'));
    const undo = bar.getByRole('button', { name: 'Undo' });
    const redo = bar.getByRole('button', { name: 'Redo' });
    expect(undo).toBeDisabled();
    expect(redo).toBeDisabled();
    expect(density()).toBe('standard');

    await fireEvent.change(bar.getByRole('combobox', { name: 'Density' }), { target: { value: 'compact' } });
    expect(density()).toBe('compact');
    expect(onConfigChange).toHaveBeenLastCalledWith(expect.objectContaining({ density: 'compact' }), { type: 'density', density: 'compact' });
    expect(undo).toBeEnabled();

    await fireEvent.click(undo);
    expect(density()).toBe('standard');
    expect(bar.getByRole('combobox', { name: 'Density' })).toHaveValue('standard');
    expect(redo).toBeEnabled();

    await fireEvent.click(redo);
    expect(density()).toBe('compact');
  });
});
