<script lang="ts">
  import '../app.css';
  import { asset, resolve } from '$app/paths';
  import { page } from '$app/state';
  import type { Snippet } from 'svelte';
  import { nav, pageBySlug, siteUrl } from '../nav';

  let { children }: { children: Snippet } = $props();

  const slug = $derived(page.route.id ? page.route.id.replace(/^\//, '') : null);
  const current = $derived(slug === null ? undefined : pageBySlug(slug));
  const title = $derived(current ? (current.slug ? `${current.title} · GridWise for Svelte` : 'GridWise: the Svelte data grid') : 'Page not found · GridWise for Svelte');
  const canonical = $derived(current ? `${siteUrl}${current.slug}` : undefined);
  const href = (s: string) => resolve(`/${s}` as '/');
</script>

<svelte:head>
  <title>{title}</title>
  {#if current?.description}<meta name="description" content={current.description} />{/if}
  {#if canonical}
    <link rel="canonical" href={canonical} />
    <meta property="og:title" content={title} />
    <meta property="og:url" content={canonical} />
  {:else}
    <meta name="robots" content="noindex" />
  {/if}
</svelte:head>

<div class="min-h-screen bg-white text-slate-900">
  <header class="flex items-center gap-3 border-b border-slate-200 px-6 py-3">
    <a href={href('')} class="flex items-center gap-2 font-semibold">
      <img src={asset('favicon.svg')} alt="" width="24" height="24" />
      GridWise <span class="text-slate-500">for Svelte</span>
    </a>
  </header>
  <div class="flex">
    <nav aria-label="Docs" class="w-60 shrink-0 border-r border-slate-200 p-4">
      {#each nav as section (section.title)}
        <p class="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">{section.title}</p>
        <ul class="mb-4">
          {#each section.pages as p (p.slug)}
            <li>
              <a
                href={href(p.slug)}
                aria-current={current?.slug === p.slug ? 'page' : undefined}
                class="block rounded px-2 py-1 text-sm hover:bg-slate-100 aria-[current=page]:font-semibold"
              >
                {p.title}
              </a>
            </li>
          {/each}
        </ul>
      {/each}
    </nav>
    <main class="min-w-0 flex-1 p-8">
      {@render children()}
    </main>
  </div>
  <footer class="border-t border-slate-200 px-6 py-4 text-sm text-slate-500">
    MIT licensed · <a class="underline" href="https://github.com/normanaranez/svelte-gridwise">GitHub</a>
  </footer>
</div>
