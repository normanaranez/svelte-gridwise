<!-- Sponsor tiers on the home page (React's Sponsors). Empty tiers invite sponsors instead of showing logos. -->
<script lang="ts" module>
  import { asset } from '$app/paths';

  interface Sponsor {
    name: string;
    url: string;
    /** Path under `static/`, e.g. `sponsors/acme.svg`. Without one, the name is shown. */
    logo?: Parameters<typeof asset>[0];
  }
  interface SponsorTier {
    /** Plural heading, e.g. "Champions". */
    name: string;
    /** Singular, for "Become a …". */
    one: string;
    size: 'lg' | 'md' | 'sm';
    sponsors: Sponsor[];
  }

  /** Highest tier first (React's brand/sponsors.ts). Add sponsors here; an empty tier shows an invitation instead. */
  const SPONSOR_TIERS: SponsorTier[] = [
    { name: 'Champions', one: 'Champion', size: 'lg', sponsors: [] },
    { name: 'Partners', one: 'Partner', size: 'md', sponsors: [] },
    { name: 'Backers', one: 'Backer', size: 'sm', sponsors: [] },
  ];

  const slot = {
    lg: 'h-32 min-w-64 text-lg',
    md: 'h-24 min-w-48 text-base',
    sm: 'h-16 min-w-36 text-sm',
  } as const;
</script>

<script lang="ts">
  import Icon from '#lib/site/Icon.svelte';
  import { SPONSOR_URL } from '#lib/site.ts';
  import Reveal from './Reveal.svelte';
</script>

<section class="ov-section" aria-labelledby="sponsors">
  <div class="ov-container">
    <Reveal class="mx-auto max-w-2xl text-center">
      <p class="ov-eyebrow">Backed by</p>
      <h2 id="sponsors" class="ov-h2 mt-3">Sponsors</h2>
      <p class="ov-lead mt-4">Sponsors keep GridWise free, maintained and moving forward. Your logo could be the first one here.</p>
    </Reveal>
    <div class="mt-12 flex flex-col gap-12">
      {#each SPONSOR_TIERS as tier, n (tier.name)}
        {const id = $derived(`sponsor-tier-${tier.name.toLowerCase()}`)}
        <Reveal delay={n}>
          <div role="group" aria-labelledby={id} class="flex flex-col items-center gap-4">
            <h3 {id} class="text-xs font-semibold tracking-[0.16em] text-fg-muted uppercase">{tier.name}</h3>
            <ul class="flex flex-wrap justify-center gap-3">
              {#each tier.sponsors as s (s.name)}
                <li>
                  <a href={s.url} target="_blank" rel="noreferrer" class="gw-card flex items-center justify-center px-6 font-semibold text-heading {slot[tier.size]}">
                    {#if s.logo}<img src={asset(s.logo)} alt={s.name} class="max-h-[60%] max-w-full" loading="lazy" />{:else}{s.name}{/if}
                  </a>
                </li>
              {/each}
              <li>
                <a
                  href={SPONSOR_URL}
                  target="_blank"
                  rel="noreferrer"
                  class="group flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line-strong px-6 text-fg-muted transition-colors hover:border-link hover:text-link {slot[tier.size]}"
                >
                  <span class="flex items-center gap-2 font-semibold">
                    <span class="text-gw-blue-700 transition-transform group-hover:scale-110 dark:text-gw-mint-400"><Icon name="heart" /></span>
                    Become a {tier.one}
                  </span>
                  {#if tier.sponsors.length === 0 && tier.size !== 'sm'}
                    <span aria-hidden="true" class="text-xs">Your logo here</span>
                  {/if}
                </a>
              </li>
            </ul>
          </div>
        </Reveal>
      {/each}
    </div>
  </div>
</section>
