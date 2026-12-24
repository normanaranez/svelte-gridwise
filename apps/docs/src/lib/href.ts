import { resolve } from '$app/paths';

/**
 * The URL of a docs page by its nav slug (`''` is the overview), with the base path in front (`/svelte-gridwise` on
 * GitHub Pages). A hard-coded `/features/x` breaks under the base path. A `#hash` is kept.
 */
export function href(slug: string): string {
  const [path = '', hash] = slug.replace(/^\//, '').split('#');
  // `resolve` is typed to the app's route ids; nav slugs are checked against the routes by the build's crawler.
  const url = resolve(`/${path}` as '/');
  return hash === undefined ? url : `${url}#${hash}`;
}
