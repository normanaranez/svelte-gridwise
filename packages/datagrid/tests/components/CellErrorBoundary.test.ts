// Svelte-only additions to the CellErrorBoundary twins in DataGridBehaviour.test.ts.
import { render } from '@testing-library/svelte';
import BoundaryHost from './fixtures/BoundaryHost.svelte';

describe('CellErrorBoundary (Svelte)', () => {
  it('passes a thrown non-Error value on unchanged, as React componentDidCatch does', () => {
    const onError = vi.fn();
    render(BoundaryHost, { fail: true, throwNull: true, onError });
    expect(onError).toHaveBeenCalledWith(null);
  });
});
