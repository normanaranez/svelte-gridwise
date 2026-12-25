// Svelte-only (Phase 7 audit, FEATURE_PARITY §3.8 `GridUiContext`): React's `useGridUi` throws outside a grid, and every
// grid gives its parts its own context (two grids never share one).
import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { renderHook } from '../renderHook.svelte';
import { useGridUi } from '../../src/components/GridContext';
import { DataGrid, type GridColumnDef } from '../../src';

describe('GridUiContext', () => {
  it('useGridUi throws outside a grid', () => {
    expect(() => renderHook(() => useGridUi())).toThrow('Grid components must be rendered inside <DataGrid>.');
  });

  it("each grid's parts read their own grid's context", () => {
    interface Row {
      id: string;
      v: string;
    }
    const columns: GridColumnDef<Row>[] = [{ accessorKey: 'v', header: 'V' }];
    render(DataGrid<Row>, { columns, data: [{ id: 'a', v: 'One' }], getRowId: (r: Row) => r.id, height: 200 });
    render(DataGrid<Row>, { columns, data: [{ id: 'b', v: 'Two' }], getRowId: (r: Row) => r.id, height: 200 });
    const roots = [...document.querySelectorAll('.dg-root')];
    expect(roots).toHaveLength(2);
    expect(roots[0]!.querySelector('[data-row-id]')?.getAttribute('data-row-id')).toBe('a');
    expect(roots[1]!.querySelector('[data-row-id]')?.getAttribute('data-row-id')).toBe('b');
  });
});
