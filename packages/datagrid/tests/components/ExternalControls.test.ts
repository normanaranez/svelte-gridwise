// Twin of React's ExternalControls.test.tsx. React's ref is the component `render` returns and `act` is `flushSync`.
// The sidebar tests land with the sidebar (Phase 4 group 5), openShortcuts with hotkeys (group 16) and ref.views with
// views (group 7).
import { render, screen, waitFor, within } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import { DataGrid, type DataGridProps } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

const people = makePeople(5);
const renderGrid = (props: Partial<DataGridProps<Person>> = {}) => {
  const utils = render(DataGrid<Person>, { columns: flatColumns, data: people, getRowId: (r: Person) => r.id, ...props });
  return { ref: utils.component, ...utils };
};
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
});
