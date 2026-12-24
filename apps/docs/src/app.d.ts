// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {}
  /** The year of the build (vite.config.ts `define`), so the footer's © never differs between prerender and hydration. */
  const __BUILD_YEAR__: number;
}

export {};
