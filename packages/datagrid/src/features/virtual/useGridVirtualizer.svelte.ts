/**
 * Row and column virtualizers (React's `useGridVirtualizer`). Pinned columns are rendered outside the column
 * virtualizer and never virtualized away; the virtualizer only sees the center columns, padded by the pinned widths
 * on each side.
 *
 * `@tanstack/svelte-virtual` returns a store that re-emits the same mutated `Virtualizer` (CLAUDE.md, trap 1). The
 * returned getters subscribe through `fromStore`, whose reads re-run on every emit; callers read what they need from
 * the instance (`getVirtualItems()`), never `$derived(instance)`. Options are synced with `setOptions` on `get(store)`
 * inside `untrack`, so the sync never subscribes to what it emits.
 */
import { createVirtualizer, measureElement, type SvelteVirtualizer, type VirtualizerOptions } from '@tanstack/svelte-virtual';
import { untrack } from 'svelte';
import { fromStore, get } from 'svelte/store';
import type { ElementRef } from '../../components/GridContext';

export interface GridVirtualizerOptions {
  scrollRef: ElementRef<HTMLDivElement>;
  rowCount: number;
  rowHeight: number;
  getRowHeight?: (index: number) => number;
  getRowKey: (index: number) => string;
  dynamicRowHeight: boolean;
  overscan: number;
  /** Widths of the unpinned (center) columns, in display order. */
  centerColumnSizes: number[];
  startPinnedWidth: number;
  endPinnedWidth: number;
  columnOverscan: number;
  isRtl: boolean;
  /** Header height, so scrolled-to rows are not hidden under the sticky header. */
  headerHeight: number;
  /** Height of the sticky stack at the bottom (pinned bottom rows, totals), so scrolled-to rows stay clear of it. */
  footerHeight?: number;
}

export type GridVirtualizer = SvelteVirtualizer<HTMLDivElement, HTMLDivElement>;
type Options = Partial<VirtualizerOptions<HTMLDivElement, HTMLDivElement>>;

export function useGridVirtualizer(options: () => GridVirtualizerOptions): {
  readonly rowVirtualizer: GridVirtualizer;
  readonly columnVirtualizer: GridVirtualizer;
} {
  const rowOptions = (): Options => {
    const { scrollRef, rowCount, rowHeight, getRowHeight, getRowKey, dynamicRowHeight, overscan, headerHeight, footerHeight = 0 } = options();
    const el = scrollRef.current;
    return {
      count: rowCount,
      getScrollElement: () => el,
      estimateSize: getRowHeight ?? (() => rowHeight),
      getItemKey: getRowKey,
      overscan,
      scrollPaddingStart: headerHeight,
      scrollPaddingEnd: footerHeight,
      // svelte-virtual merges options into the previous ones, so turning dynamic heights off passes core's default back
      // (React's next options would simply leave it out).
      measureElement: dynamicRowHeight ? (node: Element) => node.getBoundingClientRect().height : measureElement,
    };
  };
  const columnOptions = (): Options => {
    const { scrollRef, centerColumnSizes, columnOverscan, startPinnedWidth, endPinnedWidth, isRtl } = options();
    const el = scrollRef.current;
    return {
      count: centerColumnSizes.length,
      getScrollElement: () => el,
      estimateSize: (i: number) => centerColumnSizes[i] ?? 150,
      overscan: columnOverscan,
      paddingStart: startPinnedWidth,
      paddingEnd: endPinnedWidth,
      isRtl,
    };
  };

  const initialRect = { width: 1024, height: 600 };
  const rows = createVirtualizer<HTMLDivElement, HTMLDivElement>({
    ...(untrack(rowOptions) as VirtualizerOptions<HTMLDivElement, HTMLDivElement>),
    initialRect,
  });
  const columns = createVirtualizer<HTMLDivElement, HTMLDivElement>({
    ...(untrack(columnOptions) as VirtualizerOptions<HTMLDivElement, HTMLDivElement>),
    horizontal: true,
    initialRect,
  });

  // Sync before the DOM update, so the rows rendered match the new count (React passes options during render).
  $effect.pre(() => {
    const next = rowOptions();
    untrack(() => get(rows).setOptions(next));
  });
  $effect.pre(() => {
    const next = columnOptions();
    untrack(() => get(columns).setOptions(next));
  });

  // Column widths change on resize: re-measure the horizontal virtualizer.
  $effect(() => {
    const { centerColumnSizes, startPinnedWidth, endPinnedWidth } = options();
    void centerColumnSizes.join(',');
    void startPinnedWidth;
    void endPinnedWidth;
    untrack(() => get(columns).measure());
  });
  $effect(() => {
    const { rowHeight, dynamicRowHeight } = options();
    void rowHeight;
    if (!dynamicRowHeight) untrack(() => get(rows).measure());
  });

  const rowStore = fromStore(rows);
  const columnStore = fromStore(columns);
  return {
    get rowVirtualizer() {
      return rowStore.current;
    },
    get columnVirtualizer() {
      return columnStore.current;
    },
  };
}
