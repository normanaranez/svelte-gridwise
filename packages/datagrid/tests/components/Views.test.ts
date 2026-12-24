// Svelte-only: the toolbar's Views popover and the panel's blur-to-save. React has no component test for either
// (its docs example and e2e cover them).
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { flushSync, tick } from 'svelte';
import { describe, expect, it } from 'vitest';
import { DataGrid, type DataGridProps } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const renderGrid = (props: Partial<DataGridProps<Person>> = {}) => {
  const utils = render(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId: (r: Person) => r.id, ...props });
  return { ref: utils.component, ...utils };
};
const viewsButton = () => within(screen.getByRole('toolbar')).getByRole('button', { name: /Views|Mine/ });

describe('views', () => {
  it('the toolbar Views button opens the panel, and applying a view closes it', async () => {
    const { ref } = renderGrid({ sidebar: { views: true } });
    flushSync(() => ref.views.saveAsNew('Mine'));
    flushSync(() => ref.views.clearActive());
    await fireEvent.click(viewsButton());
    expect(viewsButton()).toHaveAttribute('aria-expanded', 'true');
    const dialog = screen.getByRole('dialog', { name: 'Views' });
    await fireEvent.click(within(dialog).getByRole('button', { name: /^Mine/ }));
    expect(screen.queryByRole('dialog', { name: 'Views' })).not.toBeInTheDocument();
    expect(viewsButton()).toHaveAttribute('aria-expanded', 'false');
    expect(viewsButton()).toHaveTextContent('Mine');
  });

  it('the toolbar button shows the modified dot once the layout differs from the active view', () => {
    const { ref } = renderGrid({ sidebar: { views: true } });
    flushSync(() => ref.views.saveAsNew('Mine'));
    expect(within(viewsButton()).queryByLabelText('Modified')).not.toBeInTheDocument();
    flushSync(() => ref.setConfig({ sorting: [{ id: 'age', desc: true }] }));
    expect(within(viewsButton()).getByLabelText('Modified')).toBeInTheDocument();
  });

  it('leaving the rename field saves the new name', async () => {
    const { ref } = renderGrid({ sidebar: { views: true, defaultTab: 'views' }, initialConfig: { sidebarOpen: true } });
    flushSync(() => ref.views.saveAsNew('Mine'));
    const panel = within(screen.getByRole('tabpanel', { name: 'Views' }));
    await fireEvent.click(panel.getByRole('button', { name: 'Rename Mine' }));
    const input = panel.getByRole('textbox', { name: 'Rename Mine' });
    await waitFor(() => expect(input).toHaveFocus());
    await fireEvent.input(input, { target: { value: 'Ours' } });
    await fireEvent.blur(input);
    expect(ref.views.state.views.map((v) => v.name)).toEqual(['Ours']);
  });

  it('a blur fired while the panel is removed does not save the half-typed name', async () => {
    const { ref } = renderGrid({ sidebar: { views: true, defaultTab: 'views' }, initialConfig: { sidebarOpen: true } });
    flushSync(() => ref.views.saveAsNew('Mine'));
    const panel = within(screen.getByRole('tabpanel', { name: 'Views' }));
    await fireEvent.click(panel.getByRole('button', { name: 'Rename Mine' }));
    const input = panel.getByRole('textbox', { name: 'Rename Mine' });
    await fireEvent.input(input, { target: { value: 'Ou' } });
    // Chrome blurs the focused input as the closing panel removes it; React never sees that blur.
    void fireEvent.blur(input);
    flushSync(() => ref.closeSidebar());
    await tick();
    expect(ref.views.state.views.map((v) => v.name)).toEqual(['Mine']);
  });
});
