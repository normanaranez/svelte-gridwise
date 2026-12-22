/**
 * Site navigation, the same model as React's `apps/docs/src/nav.ts`. Phase 1 lists only the pages that exist; Phase 5
 * fills in every section with React's slugs.
 */
export interface NavPage {
  slug: string;
  title: string;
  /** Extra words for the nav search. */
  keywords?: string;
  /** Search-result snippet; by default the build takes the page's opening prose. */
  description?: string;
  advanced?: boolean;
  /** `full`: no sidebar or table of contents (landing page, playground). */
  layout?: 'full';
}

export interface NavSection {
  title: string;
  pages: NavPage[];
}

export const nav: NavSection[] = [
  {
    title: 'Getting Started',
    pages: [
      { slug: '', title: 'Overview', keywords: 'features kitchen sink demo', layout: 'full' },
      { slug: 'getting-started', title: 'Getting Started', keywords: 'install tailwind css sveltekit setup' },
    ],
  },
];

export const pages: NavPage[] = nav.flatMap((s) => s.pages);

export const pageBySlug = (slug: string): NavPage | undefined => pages.find((p) => p.slug === slug);

/** The deployed site; also the package's homepage. */
export const siteUrl = 'https://normanaranez.github.io/svelte-gridwise/';
