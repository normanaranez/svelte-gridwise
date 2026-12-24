/**
 * Whether each docs page documents something that works today (`ready`) or something still coming (`soon`). A soon
 * page is noindex, left out of the sitemap, badged "Soon" in the nav and links React's page; an unfinished part of a
 * ready page sits in a `<Soon>` callout. Kept in step with the library's unfinished list and the README by
 * `tests/featureStatus.test.ts`; a Step C group flips its page to `ready` when it lands.
 */
import { pages } from './nav';

export type Status = 'ready' | 'soon';

const SOON: readonly string[] = [
  // The keyboard shortcuts dialog and the keyboard and accessibility pass: Step C's first group.
  'hotkeys',
];

export const featureStatus: Record<string, Status> = Object.fromEntries(
  pages.map((p) => [p.slug, SOON.includes(p.slug) ? 'soon' : 'ready']),
);

export const statusOf = (slug: string): Status => featureStatus[slug] ?? 'ready';

/** Where each item of the README's "Coming soon" list is documented. */
export const soonParts: Record<string, string> = {
  'Keyboard shortcuts dialog': 'hotkeys',
  DataGridThemeProvider: 'theming',
  'bind:config': 'features/persistence',
};

/** The same page on the React site. */
export const reactUrl = (slug: string): string => `https://normanaranez.github.io/react-gridwise/${slug}`;
