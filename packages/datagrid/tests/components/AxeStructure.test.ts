// Svelte-only: ARIA structure that axe checks on the docs site (e2e/site.spec.ts) and React's a11y spec never reached:
// it scans only grids that have finished loading, and never the sidebar. Run here with axe-core's structural rules,
// which need no layout, so a regression fails in jsdom long before the docs crawl (DECISIONS D45).
import { render, screen, waitFor } from '@testing-library/svelte';
import axe from 'axe-core';
import { DataGrid, type DataGridProps, type FetchPage } from '../../src';
import { flatColumns, groupedColumns, makePeople, type Person } from '../fixtures';

const RULES = ['aria-required-children', 'aria-required-parent', 'listitem', 'list'];
const getRowId = (r: Person) => r.id;
const renderGrid = (props: Partial<DataGridProps<Person>> = {}) =>
  render(DataGrid<Person>, { columns: flatColumns, data: makePeople(5), getRowId, ...props });

async function violations(): Promise<string[]> {
  const results = await axe.run(document.body, { runOnly: { type: 'rule', values: RULES } });
  return results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.html.slice(0, 80)} ${n.failureSummary ?? ''}`).join(' | ')}`);
}

describe('ARIA structure (axe)', () => {
  it('a grid with no rows keeps its "No rows to show" status inside a row and cell', async () => {
    renderGrid({ data: [] });
    const status = screen.getByRole('status', { name: 'No rows to show' });
    expect(status.closest('[role="gridcell"]')?.parentElement).toHaveAttribute('role', 'row');
    expect(await violations()).toEqual([]);
  });

  it('a grid loading its first page keeps the loading status inside a row and cell', async () => {
    const fetchPage: FetchPage<Person> = () => new Promise(() => {});
    renderGrid({ data: undefined, fetchPage, loadingState: 'Loading people' });
    await screen.findByText('Loading people');
    expect(await violations()).toEqual([]);
  });

  it('a grid loading its first page with the default skeleton rows passes', async () => {
    const fetchPage: FetchPage<Person> = () => new Promise(() => {});
    renderGrid({ data: undefined, fetchPage });
    await waitFor(() => expect(document.querySelector('.dg-skeleton')).not.toBeNull());
    expect(screen.getByRole('grid')).toHaveAttribute('aria-busy', 'true');
    expect(await violations()).toEqual([]);
  });

  it('a failed first page keeps its alert inside a row and cell', async () => {
    const fetchPage: FetchPage<Person> = () => Promise.reject(new Error('Server down'));
    renderGrid({ data: undefined, fetchPage });
    const alert = await screen.findByRole('alert');
    expect(alert.closest('[role="gridcell"]')?.parentElement).toHaveAttribute('role', 'row');
    expect(await violations()).toEqual([]);
  });

  it("the sidebar's column tree items sit in lists", async () => {
    renderGrid({ columns: groupedColumns, initialConfig: { sidebarOpen: true } });
    await waitFor(() => expect(screen.getByRole('complementary')).toBeInTheDocument());
    expect(await violations()).toEqual([]);
  });
});
