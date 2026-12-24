// Svelte-only: React's component tests don't render these tree options (its unit tests cover the logic, copied in
// `tests/unit/treeData.test.ts`). These check each option reaches the grid: the `renderLabel` snippet, the child count,
// the column header, `isOpenByDefault`, `excludeChildrenWhenFiltering` and `selectDescendants: false`, plus the
// indentation of the tree column on screen and in exports.
import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { createRawSnippet, flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type GridColumnDef, type GridRow } from '../../src';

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

const columns: GridColumnDef<Item>[] = [{ accessorKey: 'size', header: 'Size', meta: { dataType: 'number' } }];

const treeLabels = () =>
  screen
    .getAllByRole('gridcell')
    .filter((c) => c.getAttribute('data-col-id') === 'dg-tree')
    .map((c) => c.textContent);

const renderTree = (extra: Partial<DataGridProps<Item>> = {}) =>
  render(DataGrid<Item>, { columns, data: items, getRowId: (r: Item) => r.id, height: 400, treeData: { getDataPath: (r: Item) => r.path }, ...extra });

describe('tree data options in the grid', () => {
  it('renderLabel renders a snippet with the row and its label', () => {
    const renderLabel = createRawSnippet((row: () => GridRow<Item>, label: () => string) => ({
      render: () => `<b data-testid="label-${row().id}">${label().toUpperCase()}</b>`,
    }));
    renderTree({ treeData: { getDataPath: (r) => r.path, column: { renderLabel } } });
    expect(treeLabels()).toEqual(['DOCUMENTS', 'PICTURES']);
    expect(screen.getAllByTestId(/^label-/)).toHaveLength(2);
  });

  it('showChildCount shows how many children a parent has, and the header option names the column', () => {
    renderTree({ treeData: { getDataPath: (r) => r.path, column: { showChildCount: true, header: 'Files' } } });
    expect(treeLabels()).toEqual(['Documents(2)', 'Pictures(1)']);
    expect(screen.getByRole('columnheader', { name: /Files/ })).toBeInTheDocument();
  });

  it('isOpenByDefault decides per row which rows start open', () => {
    // Without it nothing starts open (defaultExpanded 0); depth decides here because the folders are fillers.
    renderTree({ treeData: { getDataPath: (r) => r.path, isOpenByDefault: (_r, depth) => depth <= 1 } });
    expect(treeLabels()).toEqual(['Documents', 'cv.pdf', 'Taxes', '2025.pdf', 'Pictures', 'cat.png']);
  });

  it('excludeChildrenWhenFiltering hides the children of a matching parent that do not match', async () => {
    vi.useFakeTimers();
    try {
      renderTree({ treeData: { getDataPath: (r) => r.path, defaultExpanded: -1, excludeChildrenWhenFiltering: true } });
      await fireEvent.input(screen.getByRole('searchbox'), { target: { value: 'Documents' } });
      flushSync(() => vi.advanceTimersByTime(300));
      expect(treeLabels()).toEqual(['Documents']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('without excludeChildrenWhenFiltering, a matching parent keeps all its children', async () => {
    vi.useFakeTimers();
    try {
      renderTree({ treeData: { getDataPath: (r) => r.path, defaultExpanded: -1 } });
      await fireEvent.input(screen.getByRole('searchbox'), { target: { value: 'Documents' } });
      flushSync(() => vi.advanceTimersByTime(300));
      expect(treeLabels()).toEqual(['Documents', 'cv.pdf', 'Taxes', '2025.pdf']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('selectDescendants: false selects only the parent row', async () => {
    interface Person {
      id: string;
      name: string;
      managerId: string | null;
    }
    const people: Person[] = [
      { id: '1', name: 'Ada', managerId: null },
      { id: '2', name: 'Grace', managerId: '1' },
    ];
    const onSelectionChange = vi.fn();
    render(DataGrid<Person>, {
      columns: [{ accessorKey: 'name', header: 'Name' }],
      data: people,
      getRowId: (r: Person) => r.id,
      selectionMode: 'multiple',
      checkboxSelection: true,
      onSelectionChange,
      treeData: { getParentId: (r: Person) => r.managerId, getLabel: (r: Person) => r.name, defaultExpanded: -1, selectDescendants: false },
    });
    const adaRow = screen.getAllByRole('row').find((r) => r.getAttribute('data-row-id') === '1')!;
    await fireEvent.click(within(adaRow).getByRole('checkbox'));
    expect((onSelectionChange.mock.calls.at(-1)![1] as Person[]).map((p) => p.id)).toEqual(['1']);
    const graceRow = screen.getAllByRole('row').find((r) => r.getAttribute('data-row-id') === '2')!;
    expect((within(graceRow).getByRole('checkbox') as HTMLInputElement).checked).toBe(false);
  });

  it('the tree column is 260px wide by default, and column.size sets its width', () => {
    const width = () => (screen.getAllByRole('columnheader').find((h) => h.textContent?.includes('Group')) as HTMLElement).style.width;
    const { unmount } = renderTree();
    expect(width()).toBe('260px');
    unmount();
    renderTree({ treeData: { getDataPath: (r) => r.path, column: { size: 300 } } });
    expect(width()).toBe('300px');
  });

  it('indents each level of the tree column by 18px', async () => {
    renderTree({ treeData: { getDataPath: (r) => r.path, defaultExpanded: -1 } });
    const indent = (label: string) =>
      (screen.getAllByRole('gridcell').find((c) => c.getAttribute('data-col-id') === 'dg-tree' && c.textContent === label)!
        .querySelector('span') as HTMLElement).style.paddingInlineStart;
    expect(indent('Documents')).toBe('0px');
    expect(indent('Taxes')).toBe('18px');
    expect(indent('2025.pdf')).toBe('36px');
  });
});

describe('tree data export', () => {
  afterEach(() => vi.restoreAllMocks());

  it('exports the tree column with four spaces per level', async () => {
    let blob: Blob | null = null;
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn((b: Blob) => ((blob = b), 'blob:x')) });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const ref = renderTree({ treeData: { getDataPath: (r) => r.path, defaultExpanded: -1 } }).component;
    await ref.exportData({ format: 'csv', includeHeaders: false });
    const text = (await (blob as unknown as Blob).text()).replace(/^\uFEFF/, '');
    const labels = text.split(/\r?\n/).filter(Boolean).map((line) => line.split(',')[0]);
    expect(labels).toContain('"    Taxes"'); // the CSV writer quotes values with leading spaces
    expect(labels).toContain('"        2025.pdf"');
  });
});
