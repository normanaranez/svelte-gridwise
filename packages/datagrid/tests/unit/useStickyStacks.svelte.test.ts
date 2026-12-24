// Svelte-only: React tests `useStickyStacks` only through e2e (real layout). Here the heights are stubbed.
import { afterEach, describe, expect, test, vi } from 'vitest';
import { renderHook } from '../renderHook.svelte';
import { useStickyStacks } from '../../src/features/pinnedRows/useStickyStacks.svelte';

afterEach(() => vi.restoreAllMocks());

function scrollWith(...sides: string[]) {
  const el = document.createElement('div');
  for (const side of sides) {
    const block = document.createElement('div');
    block.setAttribute('data-dg-sticky', side);
    // A nested block (the totals inside the bottom stack) must not count twice.
    block.appendChild(document.createElement('div')).setAttribute('data-dg-sticky', side);
    el.appendChild(block);
  }
  return el;
}

describe('useStickyStacks (Svelte)', () => {
  test('measures the top and bottom sticky blocks of the scroll element, and re-measures when deps change', () => {
    let height = 40;
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      const side = this.getAttribute('data-dg-sticky');
      if (!side || this.parentElement?.hasAttribute('data-dg-sticky')) return 0;
      return side === 'top' ? height : height / 2;
    });
    const el = scrollWith('top', 'bottom');
    const { result, rerender } = renderHook((p: { dep: number }) => useStickyStacks({ current: el }, () => [p.dep]), { initialProps: { dep: 0 } });
    expect(result.current.top).toBe(40);
    expect(result.current.bottom).toBe(20);
    height = 100;
    rerender({ dep: 1 });
    expect(result.current.top).toBe(100);
    expect(result.current.bottom).toBe(50);
  });

  test("a nested grid's sticky blocks (in a detail panel) are not this grid's", () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.closest('[data-nested]') ? 999 : this.parentElement?.hasAttribute('data-dg-sticky') ? 0 : 10;
    });
    const el = scrollWith('top');
    const body = el.appendChild(document.createElement('div'));
    body.setAttribute('data-nested', '');
    body.appendChild(document.createElement('div')).setAttribute('data-dg-sticky', 'bottom');
    el.appendChild(scrollWith('bottom').firstElementChild!);
    const { result } = renderHook(() => useStickyStacks({ current: el }, () => []));
    expect(result.current.bottom).toBe(10);
  });

  test('a missing block measures 0', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(30);
    const { result } = renderHook(() => useStickyStacks({ current: scrollWith('top') }, () => []));
    expect(result.current.top).toBe(30);
    expect(result.current.bottom).toBe(0);
  });
});
