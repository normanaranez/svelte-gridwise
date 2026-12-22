// Spike S1: @tanstack/svelte-virtual 3.14 (a Svelte store, not runes) virtualizes 10k rows and keeps updating.
import { fireEvent, render, screen } from '@testing-library/svelte';
import { flushSync, tick } from 'svelte';
import VirtualList from './fixtures/VirtualList.svelte';

const makeRows = (n: number, prefix = 'Row') => Array.from({ length: n }, (_, i) => `${prefix} ${i}`);
const rendered = () => [...document.querySelectorAll<HTMLElement>('[data-index]')];

async function scrollTo(top: number) {
  const scroller = screen.getByTestId('scroller');
  Object.defineProperty(scroller, 'scrollTop', { configurable: true, value: top });
  await fireEvent.scroll(scroller);
  await tick();
}

describe('svelte-virtual contract (S1)', () => {
  it('renders only the window of 10 000 rows', async () => {
    render(VirtualList, { rows: makeRows(10_000) });
    await tick();
    const count = rendered().length;
    // 600px / 30px = 20 rows + 5 overscan.
    expect(count).toBeGreaterThan(0);
    expect(count).toBeLessThan(40);
    expect(rendered()[0]).toHaveTextContent('Row 0');
  });

  it('renders the rows at the new scroll offset', async () => {
    render(VirtualList, { rows: makeRows(10_000) });
    await tick();
    await scrollTo(30 * 5000);
    const indexes = rendered().map((el) => Number(el.dataset.index));
    expect(indexes).toContain(5000);
    expect(indexes).not.toContain(0);
  });

  it('shows new text when data is replaced with a new array', async () => {
    const view = render(VirtualList, { rows: makeRows(10_000) });
    await tick();
    await view.rerender({ rows: makeRows(10_000, 'New') });
    expect(rendered()[0]).toHaveTextContent('New 0');
  });

  it('follows a count change without looping', async () => {
    const onsync = vi.fn();
    const view = render(VirtualList, { rows: makeRows(10_000), onsync });
    await tick();
    const before = onsync.mock.calls.length;
    await view.rerender({ rows: makeRows(3), onsync });
    await tick();
    flushSync();
    expect(rendered().map((el) => el.textContent?.trim())).toEqual(['Row 0', 'Row 1', 'Row 2']);
    // One options sync per count change; a subscription in the effect would make this run away.
    expect(onsync.mock.calls.length - before).toBe(1);
  });

  it('follows a new scroll element', async () => {
    render(VirtualList, { rows: makeRows(10_000) });
    await tick();
    await fireEvent.click(screen.getByRole('button', { name: /^Swap scroller$/ }));
    await tick();
    await scrollTo(30 * 5000);
    expect(rendered().map((el) => Number(el.dataset.index))).toContain(5000);
  });

  it('syncs once when the count and the scroll element change together', async () => {
    const onsync = vi.fn();
    render(VirtualList, { rows: makeRows(10_000), onsync });
    await tick();
    const before = onsync.mock.calls.length;
    await fireEvent.click(screen.getByRole('button', { name: 'Swap scroller and halve rows' }));
    await tick();
    flushSync();
    expect(onsync.mock.calls.length - before).toBe(1);
    await scrollTo(30 * 4000);
    const indexes = rendered().map((el) => Number(el.dataset.index));
    expect(indexes).toContain(4000);
    expect(Math.max(...indexes)).toBeLessThan(5000);
  });

  it('stalls when the store value is put through $derived (the trap the grid avoids)', async () => {
    render(VirtualList, { rows: makeRows(10_000), mode: 'stalled' });
    await tick();
    await scrollTo(30 * 5000);
    // The derived first ran before the scroller was measured (no rows) and the store only ever re-emits the same
    // object, so it never recomputes: nothing renders, not even the first window.
    expect(rendered()).toHaveLength(0);
  });
});
