import { untrack } from 'svelte';

/**
 * Options a `.svelte.ts` function reads lazily: a plain object, or a getter returning one (`() => ({ ...props })`).
 * Reading through `read` inside `$derived`/`$effect`/handlers keeps them reactive; destructuring at call time would not.
 */
export type MaybeGetter<T extends object> = T | (() => T);

export function read<T extends object>(source: MaybeGetter<T>): T {
  return typeof source === 'function' ? (source as () => T)() : source;
}

/**
 * A React-style handler: its reads never subscribe the caller. An action called from an `$effect` (or a template
 * expression) would otherwise track the state it reads and writes, and loop.
 */
export function handler<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
  return (...args) => untrack(() => fn(...args));
}
