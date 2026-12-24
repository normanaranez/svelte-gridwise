/** Rows before the current page, so `aria-rowindex` is a row's place in the whole list (React's `Row.tsx`). */
export function pageOffset(grid: { pagination: { pageIndex: number; pageSize: number } | null }): number {
  return grid.pagination ? grid.pagination.pageIndex * grid.pagination.pageSize : 0;
}
