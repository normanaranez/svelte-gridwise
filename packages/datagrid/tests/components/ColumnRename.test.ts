// Twin of React's ColumnRename.test.tsx. Events are awaited (Testing Library Svelte's `fireEvent` is async), React's ref is
// the component, and the component header is a raw snippet.
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, test, vi } from 'vitest';
import { DataGrid, renderSnippet, type ConfigChangeMeta, type DataGridProps, type GridColumnDef, type GridConfig } from '../../src';

interface Item {
  id: string;
  name: string;
  email: string;
  salary: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', email: 'ada@x.io', salary: 2 },
  { id: 'b', name: 'Bob', email: 'bob@x.io', salary: 1 },
];
const pay = createRawSnippet(() => ({ render: () => '<em>Pay</em>' }));
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  { id: 'contact', header: 'Contact', columns: [{ accessorKey: 'email', header: 'Email' }] },
  { accessorKey: 'salary', header: () => renderSnippet(pay, {}), meta: { label: 'Salary' } },
];

function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const onConfigChange = vi.fn<(c: GridConfig, change: ConfigChangeMeta) => void>();
  const utils = render(DataGrid<Item>, { columns, data, getRowId: (r: Item) => r.id, height: 400, columnRenaming: true, onConfigChange, ...props });
  return { ref: utils.component, onConfigChange, ...utils };
}
const header = (id: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!;
const input = () => screen.queryByRole('textbox', { name: /^New name for/ }) as HTMLInputElement | null;
const openMenu = async (id: string) => {
  await fireEvent.contextMenu(header(id));
  return within(screen.getByRole('menu'));
};
const startRename = async (id: string) => {
  header(id).focus();
  await fireEvent.keyDown(header(id), { key: 'F2' });
  return input()!;
};
const rename = async (id: string, text: string) => {
  const box = await startRename(id);
  await fireEvent.input(box, { target: { value: text } });
  await fireEvent.keyDown(box, { key: 'Enter' });
};
const keyDownAllowed = (el: HTMLElement, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

describe('renaming a column', () => {
  test('is off by default: no menu item, and F2 does nothing', async () => {
    renderGrid({ columnRenaming: undefined });
    expect((await openMenu('email')).queryByRole('menuitem', { name: /Rename column/ })).toBeNull();
    await fireEvent.keyDown(header('email'), { key: 'F2' });
    expect(input()).toBeNull();
  });

  test('from the header menu: the title becomes a focused text box, and Enter saves it', async () => {
    const { onConfigChange } = renderGrid();
    await fireEvent.click((await openMenu('email')).getByRole('menuitem', { name: /Rename column/ }));
    const box = input()!;
    expect(box).toHaveAccessibleName('New name for Email');
    expect(box.value).toBe('Email');
    await waitFor(() => expect(box).toHaveFocus());
    await fireEvent.input(box, { target: { value: '  Work email ' } });
    await fireEvent.keyDown(box, { key: 'Enter' });
    expect(input()).toBeNull();
    expect(header('email')).toHaveTextContent('Work email');
    expect(header('email')).toHaveFocus();
    expect(onConfigChange).toHaveBeenCalledTimes(1);
    expect(onConfigChange).toHaveBeenCalledWith(expect.objectContaining({ columnLabels: { email: 'Work email' } }), {
      type: 'rename',
      columnId: 'email',
      from: 'Email',
      to: 'Work email',
    });
  });

  test('F2 on a header opens it, and Escape keeps the old title', async () => {
    const { onConfigChange } = renderGrid();
    const box = await startRename('email');
    await fireEvent.input(box, { target: { value: 'Nope' } });
    await fireEvent.keyDown(box, { key: 'Escape' });
    expect(input()).toBeNull();
    expect(header('email')).toHaveTextContent('Email');
    expect(header('email')).toHaveFocus();
    expect(onConfigChange).not.toHaveBeenCalled();
  });

  test('F2 on a header does not open the editor of the cell focused before', async () => {
    renderGrid();
    const cell = document.querySelector<HTMLElement>('[data-row-id="a"] [role="gridcell"][data-col-id="name"]')!;
    await fireEvent.mouseDown(cell);
    await fireEvent.mouseUp(cell);
    expect(await startRename('email')).toHaveAccessibleName('New name for Email');
    expect(screen.queryByRole('textbox', { name: 'Edit Name' })).toBeNull();
  });

  test('leaving the text box saves', async () => {
    renderGrid();
    const box = await startRename('email');
    await fireEvent.input(box, { target: { value: 'Mail' } });
    await fireEvent.blur(box);
    expect(input()).toBeNull();
    expect(header('email')).toHaveTextContent('Mail');
  });

  test('Enter that confirms an IME composition does not save', async () => {
    renderGrid();
    const box = await startRename('email');
    await fireEvent.keyDown(box, { key: 'Enter', isComposing: true });
    expect(input()).not.toBeNull();
  });

  test('an empty name restores the original', async () => {
    const { ref } = renderGrid({ initialConfig: { columnLabels: { email: 'Mail' } } });
    expect(header('email')).toHaveTextContent('Mail');
    await rename('email', '  ');
    expect(header('email')).toHaveTextContent('Email');
    expect(ref.getConfig()).not.toHaveProperty('columnLabels');
  });

  test('clicks and keys in the text box do not sort or reach the grid', async () => {
    const { ref } = renderGrid();
    const box = await startRename('email');
    await fireEvent.click(box);
    expect(keyDownAllowed(box, ' ')).toBe(true);
    expect(keyDownAllowed(box, 'ArrowLeft')).toBe(true);
    expect(ref.getConfig().sorting).toEqual([]);
    expect(input()).toBe(box);
  });

  test('column groups can be renamed', async () => {
    renderGrid();
    await rename('contact', 'Reach');
    expect(header('contact')).toHaveTextContent('Reach');
  });

  test('renamable: false locks a column, and a component header needs renamable: true', async () => {
    const { unmount } = renderGrid({ columns: [{ accessorKey: 'name', header: 'Name', meta: { renamable: false } }, columns[2]!] });
    for (const id of ['name', 'salary']) {
      await fireEvent.keyDown(header(id), { key: 'F2' });
      expect(input()).toBeNull();
    }
    unmount();
    renderGrid({ columns: [{ ...columns[2]!, meta: { label: 'Salary', renamable: true } } as GridColumnDef<Item>] });
    expect(header('salary').querySelector('em')).not.toBeNull();
    await rename('salary', 'Income');
    expect(header('salary')).toHaveTextContent('Income');
    expect(header('salary').querySelector('em')).toBeNull();
  });
});

describe('a renamed column', () => {
  const renamed = { initialConfig: { columnLabels: { email: 'Work email' } } };

  test('keeps its id, and the new title is used across the grid', async () => {
    renderGrid({ initialConfig: { ...renamed.initialConfig, columnFilters: [{ id: 'email', value: { kind: 'text', op: 'contains', value: 'a' } }], sidebarOpen: true } });
    expect(header('email')).toBeInTheDocument();
    expect(within(header('email')).getByRole('button', { name: 'Filter Work email' })).toBeInTheDocument();
    expect(within(screen.getByRole('complementary')).getByText('Work email')).toBeInTheDocument();
    expect(screen.queryByText('Email')).toBeNull();
  });

  test('shows without columnRenaming too, so a saved name survives turning the option off', async () => {
    renderGrid({ ...renamed, columnRenaming: false });
    expect(header('email')).toHaveTextContent('Work email');
  });

  test('is one undo step', async () => {
    const { ref } = renderGrid();
    await rename('email', 'Mail');
    await act(() => ref.undo());
    expect(header('email')).toHaveTextContent('Email');
    await act(() => ref.redo());
    expect(header('email')).toHaveTextContent('Mail');
  });

  test('"Reset this column" restores it, and only it', async () => {
    renderGrid({ initialConfig: { columnLabels: { email: 'Work email', name: 'Who' } } });
    await fireEvent.click((await openMenu('email')).getByRole('menuitem', { name: 'Reset this column' }));
    expect(header('email')).toHaveTextContent('Email');
    expect(header('name')).toHaveTextContent('Who');
  });

  test('a view without renamed titles restores them', async () => {
    const { ref } = renderGrid();
    const view = ref.getConfig();
    await rename('email', 'Mail');
    await act(() => ref.setConfig(view));
    expect(header('email')).toHaveTextContent('Email');
  });

  test('is exported with the new title', async () => {
    // jsdom has neither.
    const blobs: Blob[] = [];
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: (b: Blob) => (blobs.push(b), 'blob:test') });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: () => {} });
    const { ref } = renderGrid(renamed);
    await act(() => ref.exportData({ format: 'csv' }));
    const csv = await blobs[0]!.text();
    expect(csv).toContain('Work email');
    expect(csv).not.toContain('Email');
  });
});
