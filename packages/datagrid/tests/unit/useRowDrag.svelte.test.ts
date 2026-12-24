// Svelte-only: the row drag state that every visible row reads must not change when unrelated grid inputs do (the
// virtualizer store emits on every scroll event; the arguments getter reads it).
import { flushSync } from 'svelte';
import { describe, expect, test, vi } from 'vitest';
import { renderHook } from '../renderHook.svelte';
import { useRowDrag, type UseRowDragArgs } from '../../src/features/rowDrag/useRowDrag.svelte';
import { en } from '../../src/features/i18n/locales/en';
import type { GridRow } from '../../src/types';

type Item = { id: string };
const row = { id: 'a', depth: 0, original: { id: 'a' }, subRows: [], getIsExpanded: () => false } as unknown as GridRow<Item>;

describe('useRowDrag (Svelte)', () => {
  test('rows reading the drag state are not re-run when unrelated arguments change', () => {
    const isDroppable = vi.fn(() => true);
    const rows = [row];
    const base: Omit<UseRowDragArgs<Item>, 'disabled'> = {
      enabled: true,
      tree: false,
      rows,
      isDroppable,
      scrollRef: { current: null },
      rowVirtualizer: {} as UseRowDragArgs<Item>['rowVirtualizer'],
      onRowDrop: undefined,
      canDropRow: undefined,
      announce: () => {},
      labelOf: (r) => r.id,
      locale: en,
      refocus: () => {},
    };
    const { result, rerender } = renderHook((p: { tick: number }) => useRowDrag<Item>(() => ({ ...base, disabled: p.tick < 0 })), {
      initialProps: { tick: 0 },
    });
    let runs = 0;
    const stop = $effect.root(() => {
      $effect(() => {
        void result.current.state;
        void result.current.disabled;
        void result.current.canDrag(row);
        runs++;
      });
    });
    flushSync();
    expect(runs).toBe(1);
    const calls = isDroppable.mock.calls.length;
    rerender({ tick: 1 });
    rerender({ tick: 2 });
    flushSync();
    expect(runs).toBe(1);
    expect(isDroppable.mock.calls.length).toBe(calls);
    stop();
  });
});
