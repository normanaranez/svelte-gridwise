<script lang="ts">
  import { pageBySlug } from '../nav';
  import { reactUrl } from '../featureStatus';
  import { README_COMING_SOON } from './site';

  /**
   * The body of a coming-soon page: says the feature isn't in the Svelte grid yet and links React's page, labelled as
   * React's. No grid and no stand-in demo: a page must never show something the Svelte grid can't do.
   */
  let { slug }: { slug: string } = $props();
  const title = $derived(pageBySlug(slug)?.title ?? slug);
</script>

<section aria-labelledby="coming-soon-heading" class="not-prose my-8 rounded-[var(--radius-card)] border border-line bg-surface p-6">
  <p class="text-xs font-bold tracking-wider text-fg-muted uppercase">Coming soon</p>
  <h2 id="coming-soon-heading" class="mt-2 text-xl font-bold">{title} is coming to the Svelte grid</h2>
  <p class="mt-3 text-fg">
    It isn't finished in <code>@gridwise/svelte</code> yet. The names it uses are already in the types and warn once in
    development until it lands. The React grid has it today, with the same options.
  </p>
  <ul class="mt-4 flex flex-wrap gap-3 text-sm">
    <li>
      <a href={reactUrl(slug)} class="font-medium text-link underline underline-offset-[3px]">See it in the React docs</a>
    </li>
    <li>
      <a href={README_COMING_SOON} class="font-medium text-link underline underline-offset-[3px]">What else is coming (README)</a>
    </li>
  </ul>
</section>
