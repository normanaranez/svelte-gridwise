import type { RowData } from '@tanstack/svelte-table';
import type { GridHeader } from '../../types';

/** Center headers that overlap the rendered column window, plus the leading spacer width (React's `HeaderGroupRow`). */
export function windowHeaders<TData extends RowData>(
  headers: GridHeader<TData>[],
  range: [number, number],
): { offset: number; headers: GridHeader<TData>[] } {
  let x = 0;
  let offset = -1;
  const out: GridHeader<TData>[] = [];
  for (const h of headers) {
    const w = h.getSize();
    if (x + w > range[0] && x < range[1]) {
      if (offset < 0) offset = x;
      out.push(h);
    }
    x += w;
  }
  return { offset: Math.max(0, offset), headers: out };
}
