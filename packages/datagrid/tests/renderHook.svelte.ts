/**
 * React Testing Library's `renderHook` / `act` / `waitFor`, for `.svelte.ts` functions (as Vue's tests/renderHook.ts
 * is for composables).
 *
 * - The function runs **once**, while a host component initialises: `$effect`, `onDestroy` and `getContext` work.
 *   React re-runs the callback on every render; here only reads inside a getter, `$derived` or `$effect` see a
 *   `rerender`. So a twin passes options through a getter: React's `renderHook((p) => useX({ query: p.query }))`
 *   becomes `renderHook((p) => createX(() => ({ query: p.query })))`. A React test that mutates a closure variable and
 *   calls `rerender()` moves that value into `initialProps` (or a `$state`).
 * - A `props.x` read outside any getter while the function runs throws (after mount) unless a getter, `$derived` or
 *   `$effect` also reads that prop: otherwise no `rerender` could reach it and a ported test would pass without testing
 *   anything. A setup read that a getter also tracks is fine (TanStack's `createTable` builds from its initial options,
 *   as React's first render does). `eagerProps: true` allows an untracked read for a deliberate initial value (React's
 *   `useState(props.initial)` reads once too).
 * - `props` is read through getters over `$state.raw`: the values are the caller's own objects, never proxies (D15).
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
  options: { initialProps?: P; context?: Map<unknown, unknown>; eagerProps?: boolean } = {},
): RenderHookResult<P, R> {
  let current = $state.raw<P>({ ...options.initialProps } as P);
  let running = false;
  const eagerKeys = new Set<PropertyKey>();
  const trackedKeys = new Set<PropertyKey>();
  const props = new Proxy({} as P, {
    get: (_, key) => {
      if ($effect.tracking()) trackedKeys.add(key);
      else if (running && !options.eagerProps) eagerKeys.add(key);
      return (current as Record<PropertyKey, unknown>)[key];
    },
    has: (_, key) => key in current,
    ownKeys: () => Reflect.ownKeys(current),
    getOwnPropertyDescriptor: (_, key) => {
      const d = Reflect.getOwnPropertyDescriptor(current, key);
      return d && { ...d, configurable: true };
    },
  });
  let value: R | undefined;
  const view = render(RenderHookHost, {
    props: {
      run: () => {
        running = true;
        try {
          value = cb(props);
        } finally {
          running = false;
        }
      },
    },
    ...(options.context ? { context: options.context } : {}),
  });
  flushSync();
  for (const key of eagerKeys) {
    if (trackedKeys.has(key)) continue;
    view.unmount();
    throw new Error(
      `renderHook: props.${String(key)} was read when the function ran, outside any getter, so rerender can never ` +
        'reach it. Pass options through a getter (() => ({ ... })), or set eagerProps for a deliberate initial value.',
    );
  }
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
