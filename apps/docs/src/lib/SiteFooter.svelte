<script lang="ts">
  import { href } from './href';
  import { BMC_URL, CONTACT_URL, GITHUB_URL, LIB_VERSION, NPM_URL, SPONSOR_URL } from './site';
  import BrandLogo from './site/BrandLogo.svelte';
  import Icon from './site/Icon.svelte';

  // React's SiteFooter. Each column is a navigation landmark named after its heading; the sidebar is "Documentation",
  // so no two landmarks share a name (axe landmark-unique).
  const COLUMNS: { title: string; links: { label: string; slug?: string; url?: string }[] }[] = [
    {
      title: 'Docs',
      links: [
        { label: 'Getting started', slug: 'getting-started' },
        { label: 'Playground', slug: 'playground' },
        { label: 'API reference', slug: 'api/props' },
        { label: 'Theming', slug: 'theming' },
        { label: 'Recipes', slug: 'recipes' },
      ],
    },
    {
      title: 'Community',
      links: [
        { label: 'GitHub', url: GITHUB_URL },
        { label: 'Issues', url: `${GITHUB_URL}/issues` },
        { label: 'Discussions', url: `${GITHUB_URL}/discussions` },
        { label: 'Contributing', slug: 'contributing' },
        { label: 'Changelog', slug: 'changelog' },
      ],
    },
    {
      title: 'Support',
      links: [
        { label: 'Priority support', url: CONTACT_URL },
        { label: 'Sponsor on GitHub', url: SPONSOR_URL },
        { label: 'Buy me a coffee', url: BMC_URL },
        { label: 'npm package', url: NPM_URL },
      ],
    },
  ];

  const linkClass = 'text-sm text-fg-muted transition-colors hover:text-heading';
  const iconLink = 'flex size-9 items-center justify-center rounded-[var(--radius-control)] border border-line text-heading hover:bg-hover';
</script>

<footer class="relative mt-24 overflow-hidden border-t border-line">
  <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 -top-px mx-auto h-px max-w-3xl bg-[image:var(--gw-gradient-primary)] opacity-70"></div>
  <div class="mx-auto grid max-w-[90rem] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
    <div class="max-w-xs">
      <BrandLogo />
      <p class="mt-4 text-sm leading-relaxed text-fg-muted">The fast, flexible Svelte data grid. Free and open source under the MIT license.</p>
      <div class="mt-5 flex items-center gap-2">
        <a href={GITHUB_URL} target="_blank" rel="noreferrer" aria-label="GitHub repository" class={iconLink}><Icon name="github" /></a>
        <a href={NPM_URL} target="_blank" rel="noreferrer" aria-label="npm package" class={iconLink}><Icon name="npm" /></a>
        <a href={SPONSOR_URL} target="_blank" rel="noreferrer" aria-label="Sponsor on GitHub" class="flex size-9 items-center justify-center rounded-[var(--radius-control)] border border-line text-gw-blue-700 hover:bg-hover dark:text-gw-mint-400"
          ><Icon name="heart" /></a
        >
        <a href={BMC_URL} target="_blank" rel="noreferrer" aria-label="Buy me a coffee" class={iconLink}><Icon name="coffee" /></a>
      </div>
    </div>
    {#each COLUMNS as col (col.title)}
      <nav aria-label={col.title}>
        <h2 class="text-sm font-bold">{col.title}</h2>
        <ul class="mt-4 space-y-2.5">
          {#each col.links as l (l.label)}
            <li>
              {#if l.slug !== undefined}
                <a href={href(l.slug)} class={linkClass}>{l.label}</a>
              {:else}
                <a href={l.url} target={l.url?.startsWith('mailto:') ? undefined : '_blank'} rel="noreferrer" class={linkClass}>{l.label}</a>
              {/if}
            </li>
          {/each}
        </ul>
      </nav>
    {/each}
  </div>
  <div class="border-t border-line">
    <p class="mx-auto max-w-[90rem] px-4 py-6 text-xs text-fg-muted sm:px-6">© {__BUILD_YEAR__} Norman Aranez · MIT License · v{LIB_VERSION}</p>
  </div>
</footer>
