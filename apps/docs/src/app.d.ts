// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {}
  /** The year of the build (vite.config.ts `define`), so the footer's © never differs between prerender and hydration. */
  const __BUILD_YEAR__: number;
  /** Each nav page's search-result description by slug (vite.config.ts `define`, scripts/describe-page.ts). */
  const __PAGE_DESCRIPTIONS__: Record<string, string>;
}

export {};
