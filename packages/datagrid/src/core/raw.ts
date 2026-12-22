/**
 * Containers Svelte never proxies. `@tanstack/svelte-table` keeps the table options in a deep `$state`, which proxies
 * plain arrays and objects (and, lazily, everything inside them): rows would reach TanStack, `getSubRows` and callbacks
 * as proxies, breaking identity (`Map`/`Set` lookups, `===`) and copying on write. Svelte proxies only values whose
 * prototype is `Object.prototype` or `Array.prototype`, so these subclasses pass through as they are (D15, pinned in
 * `tests/contracts/table.test.ts`).
 */
class RawArray<T> extends Array<T> {}
class RawRecord {}

/** A shallow copy of `items` that Svelte won't proxy. Its items stay the caller's own objects. */
export function rawArray<T>(items: readonly T[]): T[] {
  const out = new RawArray<T>();
  for (let i = 0; i < items.length; i++) out.push(items[i] as T);
  return out;
}

/** A shallow copy of `record` that Svelte won't proxy. Its values stay the caller's own objects. */
export function rawRecord<T extends object>(record: T): T {
  return Object.assign(new RawRecord(), record) as T;
}
