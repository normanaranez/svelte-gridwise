/**
 * React's `useStickyStacks`: heights of the sticky blocks at the top (header, pinned top rows) and bottom (pinned
 * bottom rows, totals) of the scroll element, measured because borders and header rows make them differ from a
 * multiple of the row height. Measured in an effect (never on the server);
 * `deps` re-measures as React's deps do.
 */
import { untrack } from 'svelte';
import type { ElementRef } from '../../components/GridContext';

export interface StickyStacks {
  readonly top: number;
  readonly bottom: number;
}

export function useStickyStacks(scrollRef: ElementRef<HTMLElement>, deps: () => unknown[]): StickyStacks {
  let size = $state.raw({ top: 0, bottom: 0 });
  // A plain effect runs after the DOM update, as React's layout effect does.
  $effect(() => {
    void deps();
    const el = scrollRef.current;
    if (!el) return;
    const find = (side: string) => el.querySelector<HTMLElement>(`:scope > [data-dg-sticky="${side}"]`);
    const measure = () =>
      untrack(() => {
        const next = { top: find('top')?.offsetHeight ?? 0, bottom: find('bottom')?.offsetHeight ?? 0 };
        if (size.top !== next.top || size.bottom !== next.bottom) size = next;
      });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    for (const side of ['top', 'bottom']) {
      const node = find(side);
      if (node) observer.observe(node);
    }
    return () => observer.disconnect();
  });
  return {
    get top() {
      return size.top;
    },
    get bottom() {
      return size.bottom;
    },
  };
}
