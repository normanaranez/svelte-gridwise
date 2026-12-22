/**
 * React Testing Library's `renderHook` / `act` / `waitFor`, for `.svelte.ts` functions, so React's hook tests port with
 * their bodies intact (as Vue's tests/renderHook.ts does for composables).
 *
 * - The function runs once, while a host component initialises: `$effect`, `onDestroy` and `getContext` work.
 * - `props` is read through getters over `$state.raw`, so a function that reads `props.x` in a getter sees `rerender`,
 *   and the values are the caller's own objects, never proxies (D15: rows stay raw).
 * - `result.current` is what the function returned; functions return getters, so it reads live state the way React's
 *   re-rendered value does.
 * - `rerender` and `act` flush synchronously (`flushSync`), as React's `act` does: effects that read the new props have
 *   run when they return. Async work in `act` returns a promise that settles after it and a flush.
 * - `context` stands in for React's `wrapper` (a `QueryClientProvider`, say): a Map passed to the host's context.
 * - Hosts are unmounted after each test by Testing Library's automatic cleanup.
 */
import { render } from '@testing-library/svelte';
import { flushSync, tick } from 'svelte';
import RenderHookHost from './RenderHookHost.svelte';

export { waitFor } from '@testing-library/svelte';

export interface RenderHookResult<P, R> {
  result: { readonly current: R };
  rerender: (props?: P) => void;
  unmount: () => void;
}

export function renderHook<P extends object, R>(
  cb: (props: P) => R,
  options: { initialProps?: P; context?: Map<unknown, unknown> } = {},
): RenderHookResult<P, R> {
  let current = $state.raw<P>({ ...options.initialProps } as P);
  const props = new Proxy({} as P, {
    get: (_, key) => (current as Record<PropertyKey, unknown>)[key],
    has: (_, key) => key in current,
    ownKeys: () => Reflect.ownKeys(current),
    getOwnPropertyDescriptor: (_, key) => {
      const d = Reflect.getOwnPropertyDescriptor(current, key);
      return d && { ...d, configurable: true };
    },
  });
  let value: R | undefined;
  const view = render(RenderHookHost, {
    props: { run: () => (value = cb(props)) },
    ...(options.context ? { context: options.context } : {}),
  });
  flushSync();
  return {
    result: {
      get current() {
        return value as R;
      },
    },
    rerender: (next) => {
      if (next) current = { ...next };
      flushSync();
    },
    unmount: () => view.unmount(),
  };
}

/** Runs `fn` and flushes. Async work returns a promise that settles after it, a tick and a flush. */
export function act(fn: () => Promise<unknown>): Promise<void>;
export function act(fn: () => unknown): void;
export function act(fn: () => unknown): void | Promise<void> {
  const out = fn();
  if (out && typeof (out as Promise<unknown>).then === 'function') {
    return (out as Promise<unknown>).then(async () => {
      await tick();
      flushSync();
    });
  }
  flushSync();
  return undefined;
}
