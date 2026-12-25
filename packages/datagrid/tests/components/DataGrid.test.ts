// Twin of React's DataGrid.test.tsx.
import { cleanup, render, screen, within } from '@testing-library/svelte';
import type { ComponentProps } from 'svelte';
import { DataGrid } from '../../src';
import { flatColumns, groupedColumns, makePeople, type Person } from '../fixtures';

const getRowId = (r: Person) => r.id;

describe('DataGrid', () => {
  it('renders headers and rows from client data', () => {
    render(DataGrid<Person>, { columns: flatColumns, data: makePeople(50), getRowId });
    const grid = screen.getByRole('grid');
    expect(within(grid).getByRole('columnheader', { name: /First name/ })).toBeInTheDocument();
    expect(within(grid).getByText('First1')).toBeInTheDocument();
    expect(grid).toHaveAttribute('aria-colcount', '4');
  });

  it('renders grouped headers on two rows', () => {
    render(DataGrid<Person>, { columns: groupedColumns, data: makePeople(5), getRowId });
    expect(screen.getByRole('columnheader', { name: /^Name/ })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Details/ })).toBeInTheDocument();
    expect(screen.getAllByRole('row').filter((r) => r.getAttribute('aria-rowindex') === '1')).toHaveLength(1);
  });

  it('a column outside any header group spans every header row, so its label is centred', () => {
    render(DataGrid<Person>, { columns: groupedColumns, data: makePeople(5), getRowId });
    const rowHeight = parseFloat(screen.getAllByRole('row')[0]!.style.height);
    const joined = screen.getByRole('columnheader', { name: /^Joined/ });
    expect(joined.style.height).toBe(`${rowHeight * 2}px`);
    expect(joined.style.marginTop).toBe(`${-rowHeight}px`);
    // A grouped column keeps its own row.
    const age = screen.getByRole('columnheader', { name: /^Age/ });
    expect(age.style.height).toBe('');
    expect(age.style.marginTop).toBe('');
  });

  describe('width', () => {
    const root = () => screen.getByRole('grid').closest('.dg-root') as HTMLElement;

    it('fills its container by default, border included', () => {
      render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId });
      expect(root().style.width).toBe('100%');
      // The root has a border: with content-box sizing, 100% would be 2px wider than its container.
      expect(root().style.boxSizing).toBe('border-box');
    });

    it('takes a number as pixels and a string as any CSS length', async () => {
      const { rerender } = render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId, width: 640 });
      expect(root().style.width).toBe('640px');
      await rerender({ columns: flatColumns, data: makePeople(3), getRowId, width: '60rem' });
      expect(root().style.width).toBe('60rem');
    });
  });
});

// Svelte-only (FEATURE_PARITY §5.3, Q6): like React's, the root takes no class or style from the app; `classNames.root`
// is the way in.
test('class and style given to the grid never reach its root; classNames.root does', () => {
  const props = { columns: [{ accessorKey: 'name', header: 'Name' }], data: [{ name: 'Ada' }], getRowId: (r: { name: string }) => r.name, class: 'mine', style: 'color: red' };
  render(DataGrid, props as unknown as ComponentProps<typeof DataGrid>);
  const root = document.querySelector<HTMLElement>('.dg-root')!;
  expect(root).not.toHaveClass('mine');
  expect(root.style.color).toBe('');
  cleanup();
  render(DataGrid, { ...props, classNames: { root: 'mine' } } as unknown as ComponentProps<typeof DataGrid>);
  expect(document.querySelector('.dg-root')).toHaveClass('mine');
});

// Svelte-only (Phase 7 audit M5): React's root ends with the status footer, the announcer (when something announces)
// and the portal element; dialogs, menus and the drag preview render inside the portal, never as siblings.
test('the root ends with the footer, the announcer and the portal element', () => {
  render(DataGrid<Person>, {
    columns: [{ accessorKey: 'firstName', header: 'First name', meta: { editable: true } }],
    data: makePeople(3),
    getRowId,
    rowDrag: true,
  });
  const children = [...document.querySelector('.dg-root')!.children];
  const [footer, announcer, portal] = children.slice(-3);
  expect(footer).toHaveAttribute('aria-live', 'polite');
  expect(announcer).toHaveClass('dg-sr');
  expect(announcer).toHaveAttribute('role', 'status');
  expect(portal!.tagName).toBe('DIV');
  expect(portal!.attributes).toHaveLength(0);
});
