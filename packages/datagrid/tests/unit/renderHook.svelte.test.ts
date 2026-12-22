// The helper React's hook tests run through once their hooks become `.svelte.ts` functions (Phase 3).
import { getContext, onDestroy } from 'svelte';
import { act, renderHook } from '../renderHook.svelte';

function createCounter(options: () => { step: number }) {
  let count = $state(0);
  const step = $derived(options().step);
  return {
    get count() {
      return count;
    },
    get step() {
      return step;
    },
    add: () => (count += step),
  };
}

test('result.current reads the function state after act', () => {
  const { result } = renderHook(() => createCounter(() => ({ step: 2 })));
  act(() => result.current.add());
  act(() => result.current.add());
  expect(result.current.count).toBe(4);
});

test('rerender replaces the props a getter option reads', () => {
  const { result, rerender } = renderHook((p: { step: number }) => createCounter(() => ({ step: p.step })), {
    initialProps: { step: 1 },
  });
  expect(result.current.step).toBe(1);
  rerender({ step: 5 });
  expect(result.current.step).toBe(5);
});

test('unmount runs onDestroy and effect teardowns', () => {
  const destroyed = vi.fn();
  const teardown = vi.fn();
  const { unmount } = renderHook(() => {
    onDestroy(destroyed);
    $effect(() => teardown);
  });
  expect(destroyed).not.toHaveBeenCalled();
  unmount();
  expect(destroyed).toHaveBeenCalledOnce();
  expect(teardown).toHaveBeenCalledOnce();
});

test('act returns a promise for async work and resolves after it', async () => {
  let done = false;
  await act(async () => {
    await Promise.resolve();
    done = true;
  });
  expect(done).toBe(true);
});

test('rerender has run the effects that read the new props when it returns', () => {
  const seen = vi.fn();
  const { rerender } = renderHook(
    (props: { step: number }) => {
      $effect(() => seen(props.step));
    },
    { initialProps: { step: 1 } },
  );
  expect(seen.mock.calls).toEqual([[1]]);
  rerender({ step: 2 });
  expect(seen.mock.calls).toEqual([[1], [2]]);
});

test('context stands in for a wrapper provider', () => {
  const { result } = renderHook(() => getContext<string>('client'), { context: new Map([['client', 'query-client']]) });
  expect(result.current).toBe('query-client');
});

test("props reach the function as the caller's own objects, never proxies (D15)", () => {
  const rows = [{ id: 'a' }];
  const { result } = renderHook((p: { rows: { id: string }[] }) => () => p.rows, { initialProps: { rows } });
  expect(result.current()).toBe(rows);
});

test('an options object built from props when the function runs throws, since rerender could never reach it', () => {
  expect(() =>
    renderHook((p: { step: number }) => createCounter(((o) => () => o)({ step: p.step })), { initialProps: { step: 1 } }),
  ).toThrow(/props\.step was read when the function ran/);
});

test('a setup read is fine when a getter also tracks the prop (createTable reads its initial options)', () => {
  const create = (o: () => { step: number }) => {
    const initial = o().step;
    let current = $state(initial);
    $effect.pre(() => {
      current = o().step;
    });
    return {
      initial,
      get current() {
        return current;
      },
    };
  };
  const { result, rerender } = renderHook((p: { step: number }) => create(() => ({ step: p.step })), { initialProps: { step: 1 } });
  rerender({ step: 4 });
  expect([result.current.initial, result.current.current]).toEqual([1, 4]);
});

test('eagerProps allows a deliberate read of an initial value, as React reads useState(initial) once', () => {
  const { result, rerender } = renderHook((p: { start: number }) => p.start, { initialProps: { start: 3 }, eagerProps: true });
  rerender({ start: 9 });
  expect(result.current).toBe(3);
});
