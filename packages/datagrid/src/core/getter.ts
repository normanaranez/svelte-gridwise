/**
 * Options a `.svelte.ts` function reads lazily: a plain object, or a getter returning one (`() => ({ ...props })`).
 * Reading through `read` inside `$derived`/`$effect`/handlers keeps them reactive; destructuring at call time would not.
 */
export type MaybeGetter<T extends object> = T | (() => T);

export function read<T extends object>(source: MaybeGetter<T>): T {
  return typeof source === 'function' ? (source as () => T)() : source;
}
