<script lang="ts">
  import { currentSlug } from './currentSlug.svelte';
  import { href } from './href';
  import { LIB_VERSION } from './site';
  import BrandLogo from './site/BrandLogo.svelte';
  import ExampleSettings from './site/ExampleSettings.svelte';
  import FrameworkSwitcher from './site/FrameworkSwitcher.svelte';
  import Icon from './site/Icon.svelte';
  import RepoLinks from './site/RepoLinks.svelte';
  import SponsorButton from './site/SponsorButton.svelte';
  import ThemeToggle from './site/ThemeToggle.svelte';

  // React's SiteHeader.
  let { menuOpen, onopenmenu }: { menuOpen: boolean; onopenmenu: () => void } = $props();

  const LINKS = [
    { slug: 'getting-started', label: 'Docs' },
    { slug: 'playground', label: 'Playground' },
    { slug: 'api/props', label: 'API' },
    { slug: 'theming', label: 'Theming' },
  ];
  const slug = $derived(currentSlug());
</script>

<header class="gw-glass sticky top-0 z-40 border-b border-line">
  <div class="mx-auto flex h-16 max-w-[90rem] items-center gap-3 px-4 sm:px-6">
    <button
      type="button"
      class="flex size-9 items-center justify-center rounded-[var(--radius-control)] text-heading hover:bg-hover lg:hidden"
      aria-label="Open navigation"
      aria-expanded={menuOpen}
      aria-controls="site-drawer"
      onclick={onopenmenu}
    >
      <Icon name="menu" />
    </button>
    <BrandLogo />
    <span class="hidden rounded-full border border-line px-2 py-0.5 font-mono text-[11px] text-fg-muted sm:inline">v{LIB_VERSION}</span>
    <FrameworkSwitcher class="ms-2 hidden md:block" />
    <nav aria-label="Main" class="ms-4 hidden items-center gap-1 lg:flex">
      {#each LINKS as l (l.slug)}
        <a
          href={href(l.slug)}
          aria-current={slug === l.slug ? 'page' : undefined}
          class="rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium transition-colors hover:bg-hover {slug === l.slug ? 'text-link' : 'text-heading'}"
          >{l.label}</a
        >
      {/each}
    </nav>
    <div class="ms-auto flex items-center gap-2">
      <div class="hidden 2xl:block"><ExampleSettings /></div>
      <ThemeToggle />
      <!-- On phones the header is full; the repo links move into the menu. -->
      <div class="hidden md:block"><RepoLinks /></div>
      <div class="hidden items-center gap-2 sm:flex">
        <SponsorButton />
        <SponsorButton kind="coffee" />
      </div>
    </div>
  </div>
</header>
