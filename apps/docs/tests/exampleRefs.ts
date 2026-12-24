// How a page or component renders an example from src/examples/ (used by examples.test.ts and featureStatus.test.ts).
// Only .svelte examples are ever shown as source; the shared .ts helpers (columns.ts, mockApi.ts, toolbar.ts) are not.

/** The example names a page or component's source renders, by the way it renders them. */
export function exampleRefs(source: string) {
  return {
    /** `<Example name="…">`. */
    uses: [...source.matchAll(/<Example\b[^>]*?\bname="([^"]+)"/g)].map((m) => m[1]!),
    /** The components an `<Example files={[…]}>` shows next to its example. */
    parts: [...source.matchAll(/<Example\b[^>]*?\bfiles=\{\[([^\]]*)\]\}/g)].flatMap((m) =>
      [...m[1]!.matchAll(/'([^']+)'/g)].map((f) => f[1]!),
    ),
    /** The feature tour's tabs (`example: 'KitchenSink'`), which pass the name to <Example>. */
    tabs: [...source.matchAll(/\bexample: '(\w+)'/g)].map((m) => m[1]!),
    /** Examples a page or component imports directly (`../../examples/QuickStart.svelte`). */
    imports: [...source.matchAll(/from '[./]*examples\/(\w+)\.svelte(?:\?raw)?'/g)].map((m) => m[1]!),
  };
}

/** Every example name a page or component renders, whichever way. */
export function examplesIn(source: string): string[] {
  const { uses, parts, tabs, imports } = exampleRefs(source);
  return [...new Set([...uses, ...parts, ...tabs, ...imports])];
}

/** The examples an example renders itself (`import CustomerDetail from './CustomerDetail.svelte'`). */
export function siblingsIn(example: string): string[] {
  return [...example.matchAll(/from '\.\/(\w+)\.svelte'/g)].map((m) => m[1]!);
}
