// Spike S6: <svelte:boundary> contains a throwing cell (React wraps cells in an error boundary class).
import { render, screen } from '@testing-library/svelte';
import BoundaryTable from './fixtures/BoundaryTable.svelte';

const rows = [
  { id: 'a', name: 'Ada', price: 3 },
  { id: 'b', name: 'Grace', price: -1 },
];

describe('svelte:boundary contract (S6)', () => {
  it('shows the fallback in the throwing cell and renders its siblings', () => {
    const onerror = vi.fn();
    render(BoundaryTable, { rows, onerror });
    // Grace's price cell throws; her name cell and Ada's whole row still render.
    expect(screen.getByText('Ada')).toBeInTheDocument();
    expect(screen.getByText('Grace')).toBeInTheDocument();
    expect(screen.getByText('$3.00')).toBeInTheDocument();
    expect(screen.getAllByRole('alert').map((el) => el.textContent)).toEqual(['Cell error']);
  });

  it('passes the error to onerror', () => {
    const onerror = vi.fn();
    render(BoundaryTable, { rows, onerror });
    expect(onerror).toHaveBeenCalledTimes(1);
    const error: unknown = onerror.mock.calls[0]?.[0];
    expect(error).toBeInstanceOf(Error);
    expect(error instanceof Error && error.message).toBe('negative price');
  });

  it('contains a throwing renderSnippet cell too', () => {
    const onerror = vi.fn();
    render(BoundaryTable, { rows: [{ id: 'c', name: '', price: 1 }], onerror });
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByText('$1.00')).toBeInTheDocument();
  });

  it('retries the cell when its value changes (React resetKey)', async () => {
    const onerror = vi.fn();
    const view = render(BoundaryTable, { rows, onerror });
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    await view.rerender({ rows: [rows[0]!, { id: 'b', name: 'Grace', price: 5 }], onerror });
    expect(screen.queryAllByRole('alert')).toHaveLength(0);
    expect(screen.getByText('$5.00')).toBeInTheDocument();
  });
});
