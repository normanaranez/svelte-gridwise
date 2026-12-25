<script lang="ts">
  // The grid's stylesheet, imported once as an app would (React's main.tsx order: the library's, then the site's).
  import '@gridwise/svelte/styles.css';
  import '../app.css';
  import { page } from '$app/state';
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
  import type { Snippet } from 'svelte';
  import { statusOf } from '../featureStatus';
  import { pageBySlug, pageTitle, siteUrl } from '../nav';
  import { currentSlug } from '#lib/currentSlug.svelte.ts';
  import Drawer from '#lib/Drawer.svelte';
  import SideNav from '#lib/SideNav.svelte';
  import SiteFooter from '#lib/SiteFooter.svelte';
  import SiteHeader from '#lib/SiteHeader.svelte';
  import { exampleSettings } from '#lib/exampleSettings.svelte.ts';
  import { theme } from '#lib/theme.svelte.ts';
  import Toc from '#lib/Toc.svelte';

  // React's DocLayout: skip link, header, mobile drawer, then either the full-width page (overview, playground) or
  // sidebar + article + table of contents, and the footer.
  let { children }: { children: Snippet } = $props();

  const slug = $derived(currentSlug());
  // An error page (404) has no route; a spike page has a route but no nav entry: both stay out of search engines.
  const current = $derived(slug === null || page.status !== 200 ? undefined : pageBySlug(slug));
  const title = $derived(pageTitle(current));
  const description = $derived(current ? __PAGE_DESCRIPTIONS__[current.slug] : undefined);
  const canonical = $derived(current ? `${siteUrl}${current.slug}` : undefined);
  // A spike page and a coming-soon page stay out of search engines. An error page needs no tag of its own: a visitor
  // (or a crawler) reaches one only through 404.html, which has it in its static head (vite.config.ts), as React's.
  const error = $derived(slug === null || page.status !== 200);
  const noindex = $derived(!error && (!current || statusOf(current.slug) === 'soon'));
  const full = $derived(current?.layout === 'full');

  // The Svelte Query example's cache (React's docs wrap the app in a QueryClientProvider), kept across pages.
  const queryClient = new QueryClient();

  let menuOpen = $state(false);
  const closeMenu = () => (menuOpen = false);

  $effect(() => {
    exampleSettings.start();
    return theme.start();
  });
</script>

<svelte:head>
  <title>{title}</title>
  {#if description}<meta name="description" content={description} />{/if}
  {#if canonical}
    <!-- React's seo-pages head. -->
    <link rel="canonical" href={canonical} />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="GridWise" />
    <meta property="og:title" content={title} />
    {#if description}<meta property="og:description" content={description} />{/if}
    <meta property="og:url" content={canonical} />
    <meta property="og:image" content="{siteUrl}logo_with_name.png" />
    <meta name="twitter:card" content="summary" />
  {/if}
  {#if noindex}<meta name="robots" content="noindex" />{/if}
</svelte:head>

<QueryClientProvider client={queryClient}>
  <div class="flex min-h-screen flex-col">
    <a
      href="#content"
      class="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[60] focus:rounded-[var(--radius-control)] focus:bg-page focus:px-4 focus:py-2 focus:font-semibold focus:text-heading focus:shadow-lg"
      >Skip to content</a
    >
    <SiteHeader {menuOpen} onopenmenu={() => (menuOpen = true)} />
    <Drawer open={menuOpen} onclose={closeMenu} />
    {#if full}
      <main id="content" class="flex-1">{@render children()}</main>
    {:else}
      <div class="mx-auto flex w-full max-w-[90rem] flex-1 gap-10 px-4 sm:px-6">
        <aside class="hidden w-60 shrink-0 lg:sticky lg:top-16 lg:block lg:h-[calc(100vh-4rem)] lg:overflow-auto lg:py-8 lg:pe-2">
          <SideNav />
        </aside>
        <main id="content" class="min-w-0 flex-1 py-10">{@render children()}</main>
        <div class="py-10"><Toc /></div>
      </div>
    {/if}
    <SiteFooter />
  </div>
</QueryClientProvider>
