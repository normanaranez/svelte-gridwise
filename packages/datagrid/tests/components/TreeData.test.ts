// Twin of React's TreeData.test.tsx. React's ref is the component `render` returns; a sync `act` is `flushSync`.
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  path: string[];
  size?: number;
}

const items: Item[] = [
  { id: 'cv', path: ['Documents', 'cv.pdf'], size: 10 },
  { id: 'tax', path: ['Documents', 'Taxes', '2025.pdf'], size: 30 },
  { id: 'cat', path: ['Pictures', 'cat.png'], size: 5 },
];

const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'size', header: 'Size', meta: { dataType: 'number', aggregation: 'sum' } },
];

const treeLabels = () =>
  screen
    .getAllByRole('gridcell')
    .filter((c) => c.getAttribute('data-col-id') === 'dg-tree')
    .map((c) => c.textContent);

const act = (fn: () => void) => flushSync(fn);

function renderTree(extra: Partial<DataGridProps<Item>> = {}) {
  return render(DataGrid<Item>, {
    columns,
    data: items,
    getRowId: (r: Item) => r.id,
    height: 400,
    treeData: { getDataPath: (r: Item) => r.path },
    ...extra,
  }).component;
}

describe('tree data', () => {
  it('renders a treegrid with collapsed top-level rows and a tree column', () => {
    renderTree();
    expect(screen.getByRole('treegrid')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Group/ })).toBeInTheDocument();
    expect(treeLabels()).toEqual(['Documents', 'Pictures']);
    const docsRow = screen.getAllByRole('row').find((r) => r.textContent?.includes('Documents'));
    expect(docsRow).toHaveAttribute('aria-level', '1');
    expect(docsRow).toHaveAttribute('aria-expanded', 'false');
  });

  it('expands and collapses with the chevron', async () => {
    renderTree();
    await fireEvent.click(screen.getAllByRole('button', { name: 'Expand row' })[0]!);
    expect(treeLabels()).toEqual(['Documents', 'cv.pdf', 'Taxes', 'Pictures']);
    await fireEvent.click(screen.getByRole('button', { name: 'Collapse row' }));
    expect(treeLabels()).toEqual(['Documents', 'Pictures']);
  });

  it('opens levels with defaultExpanded and expands/collapses all through the ref', () => {
    const ref = renderTree({ treeData: { getDataPath: (r) => r.path, defaultExpanded: 1 } });
    expect(treeLabels()).toEqual(['Documents', 'cv.pdf', 'Taxes', 'Pictures', 'cat.png']);
    act(() => ref.expandAll());
    expect(treeLabels()).toContain('2025.pdf');
    act(() => ref.collapseAll());
    expect(treeLabels()).toEqual(['Documents', 'Pictures']);
  });

  it('shows aggregated values on parent rows', () => {
    renderTree();
    const docsRow = screen.getAllByRole('row').find((r) => r.textContent?.includes('Documents'))!;
    expect(within(docsRow).getByText('40')).toBeInTheDocument(); // 10 + 30
  });

  it('quick search keeps the ancestors of matching rows', async () => {
    vi.useFakeTimers();
    try {
      renderTree();
      await fireEvent.input(screen.getByRole('searchbox'), { target: { value: '2025' } });
      act(() => vi.advanceTimersByTime(300));
      act(() => {
        screen.getAllByRole('button', { name: 'Expand row' }).forEach((b) => void fireEvent.click(b));
      });
      act(() => {
        screen.queryAllByRole('button', { name: 'Expand row' }).forEach((b) => void fireEvent.click(b));
      });
      expect(treeLabels()).toEqual(['Documents', 'Taxes', '2025.pdf']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('selecting a parent checkbox selects its descendants and reports data rows', async () => {
    const onSelectionChange = vi.fn();
    renderTree({
      selectionMode: 'multiple',
      checkboxSelection: true,
      onSelectionChange,
      treeData: { getDataPath: (r) => r.path, defaultExpanded: -1 },
    });
    const docsRow = screen.getAllByRole('row').find((r) => r.textContent?.includes('Documents'))!;
    await fireEvent.click(within(docsRow).getByRole('checkbox'));
    const last = onSelectionChange.mock.calls.at(-1)!;
    expect((last[1] as Item[]).map((i) => i.id).sort()).toEqual(['cv', 'tax']);
    // Unticking one child leaves the parent mixed.
    const cvRow = screen.getAllByRole('row').find((r) => r.textContent?.includes('cv.pdf'))!;
    await fireEvent.click(within(cvRow).getByRole('checkbox'));
    expect((within(docsRow).getByRole('checkbox') as HTMLInputElement).indeterminate).toBe(true);
  });

  it('ArrowRight expands and ArrowLeft collapses on the tree column', async () => {
    renderTree();
    const grid = screen.getByRole('treegrid');
    const firstCell = screen.getAllByRole('gridcell').find((c) => c.textContent === 'Documents')!;
    await fireEvent.mouseDown(firstCell);
    await fireEvent.mouseUp(firstCell);
    await fireEvent.keyDown(grid, { key: 'ArrowRight' });
    expect(treeLabels()).toContain('cv.pdf');
    await fireEvent.keyDown(grid, { key: 'ArrowLeft' });
    expect(treeLabels()).not.toContain('cv.pdf');
  });

  it('supports nested children and parent ids', () => {
    interface Person {
      id: string;
      name: string;
      managerId: string | null;
      reports?: Person[];
    }
    const flat: Person[] = [
      { id: '1', name: 'Ada', managerId: null },
      { id: '2', name: 'Grace', managerId: '1' },
    ];
    const { unmount } = render(DataGrid<Person>, {
      columns: [{ accessorKey: 'name', header: 'Name' }],
      data: flat,
      getRowId: (r: Person) => r.id,
      treeData: { getParentId: (r: Person) => r.managerId, getLabel: (r: Person) => r.name, defaultExpanded: -1 },
    });
    expect(treeLabels()).toEqual(['Ada', 'Grace']);
    unmount();
    const nested: Person[] = [{ id: '1', name: 'Ada', managerId: null, reports: [{ id: '2', name: 'Grace', managerId: null }] }];
    render(DataGrid<Person>, {
      columns: [{ accessorKey: 'name', header: 'Name' }],
      data: nested,
      getRowId: (r: Person) => r.id,
      treeData: { getChildren: (r: Person) => r.reports, getLabel: (r: Person) => r.name, defaultExpanded: -1 },
    });
    expect(treeLabels()).toEqual(['Ada', 'Grace']);
  });

  it('counts tree rows in the footer, not data rows', () => {
    // 3 data rows + 3 folder rows (Documents, Taxes, Pictures); collapsed rows still count.
    renderTree();
    expect(screen.getByText('6 rows')).toBeTruthy();
  });
});
