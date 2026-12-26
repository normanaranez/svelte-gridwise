/**
 * Whether each docs page documents something that works today (`ready`) or something still coming (`soon`). A soon
 * page is noindex, left out of the sitemap, badged "Soon" in the nav and links React's page; an unfinished part of a
 * ready page sits in a `<Soon>` callout. Kept in step with the library's unfinished list and the Versioning page's
 * "Features still coming" list by `tests/featureStatus.test.ts`; a Step C group flips its page to `ready` when it lands.
 */
import { pages } from './nav';

export type Status = 'ready' | 'soon';

// Empty since the keyboard and accessibility pass landed with the Hotkeys page (Step C group 16). A slug listed here
// becomes a soon page; a part still coming on a ready page goes in `soonParts` and a <Soon> callout.
const SOON: readonly string[] = [];

/** Every page's status, given the pages still coming (`soon`: the list above, or a test's sample). */
export const statusesFor = (soon: readonly string[]): Record<string, Status> =>
  Object.fromEntries(pages.map((p) => [p.slug, soon.includes(p.slug) ? 'soon' : 'ready']));

export const featureStatus: Record<string, Status> = statusesFor(SOON);

export const statusOf = (slug: string): Status => featureStatus[slug] ?? 'ready';

/**
 * Where each item of the Versioning page's "Features still coming" list is documented. Empty since `bind:config`, the last item, landed
 * on the Config Persistence page; `featureStatus.test.ts` checks the mechanism with that entry as a sample.
 */
export const soonParts: Record<string, string> = {};

/** The same page on the React site. */
export const reactUrl = (slug: string): string => `https://normanaranez.github.io/react-gridwise/${slug}`;
