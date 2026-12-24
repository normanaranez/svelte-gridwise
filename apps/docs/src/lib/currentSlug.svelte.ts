import { page } from '$app/state';

/** The nav slug of the page on screen (`''` for the overview), or `null` on the error page. */
export function currentSlug(): string | null {
  return page.route.id === null ? null : page.route.id.replace(/^\//, '');
}
