// Spike S4: @tanstack/svelte-pacer 0.2 wraps the same @tanstack/pacer core (0.23.1) as React's react-pacer.
import { render } from '@testing-library/svelte';
import Paced from './fixtures/Paced.svelte';

function setup(wait?: number) {
  const ondebounced = vi.fn();
  const onthrottled = vi.fn();
  let api!: { debounce: (v: string) => void; throttle: (v: number) => void };
  const view = render(Paced, { ...(wait ? { wait } : {}), ondebounced, onthrottled, expose: (a) => (api = a) });
  return { view, api, ondebounced, onthrottled };
}

describe('svelte-pacer contract (S4)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it.each([300, 200])('debounce %ims runs only the last call, after the wait', (wait) => {
    const { api, ondebounced } = setup(wait);
    api.debounce('a');
    vi.advanceTimersByTime(wait - 1);
    api.debounce('ab');
    vi.advanceTimersByTime(wait - 1);
    expect(ondebounced).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(ondebounced.mock.calls).toEqual([['ab']]);
  });

  it('throttle 16ms runs the first call at once and one trailing call per window', () => {
    const { api, onthrottled } = setup();
    api.throttle(1);
    expect(onthrottled.mock.calls).toEqual([[1]]);
    api.throttle(2);
    api.throttle(3);
    expect(onthrottled.mock.calls).toEqual([[1]]);
    vi.advanceTimersByTime(16);
    expect(onthrottled.mock.calls).toEqual([[1], [3]]);
  });

  it('cancels pending calls on unmount', () => {
    const { view, api, ondebounced, onthrottled } = setup();
    api.debounce('x');
    api.throttle(1);
    api.throttle(2);
    view.unmount();
    vi.advanceTimersByTime(1000);
    expect(ondebounced).not.toHaveBeenCalled();
    expect(onthrottled.mock.calls).toEqual([[1]]);
  });
});
