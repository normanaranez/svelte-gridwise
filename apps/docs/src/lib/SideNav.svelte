<script lang="ts">
  import { statusOf } from '../featureStatus';
  import { nav } from '../nav';
  import { currentSlug } from './currentSlug.svelte';
  import { href } from './href';

  // React's SideNav: a filter over titles and keywords, sections, Advanced badges, plus a Soon badge for coming-soon
  // pages (featureStatus.ts).
  let { onnavigate }: { onnavigate?: () => void } = $props();

  let query = $state('');
  const q = $derived(query.trim().toLowerCase());
  const sections = $derived(
    nav
      .map((s) => ({ ...s, pages: s.pages.filter((p) => !q || `${p.title} ${p.keywords ?? ''}`.toLowerCase().includes(q)) }))
      .filter((s) => s.pages.length),
  );
  const slug = $derived(currentSlug());
  const badge = 'rounded-full border border-line px-1.5 text-[10px] font-semibold tracking-wide text-fg-muted uppercase';
</script>

<nav aria-label="Documentation" class="flex flex-col gap-6 text-sm">
  <input
    type="search"
    aria-label="Search documentation"
    placeholder="Filter pages…"
    bind:value={query}
    class="h-9 w-full rounded-[var(--radius-control)] border border-line bg-page px-3 text-heading placeholder:text-fg-muted"
  />
  {#if sections.length === 0}
    <p class="text-fg-muted">No pages match “{query}”.</p>
  {/if}
  {#each sections as section (section.title)}
    <div>
      <p class="mb-2 text-xs font-bold tracking-wider text-heading uppercase">{section.title}</p>
      <ul class="space-y-0.5 border-s border-line">
        {#each section.pages as p (p.slug)}
          {const active = $derived(slug === p.slug)}
          <li>
            <a
              href={href(p.slug)}
              aria-current={active ? 'page' : undefined}
              onclick={onnavigate}
              class="-ms-px flex items-center gap-2 border-s-2 py-1.5 ps-3 transition-colors {active
                ? 'border-gw-blue-500 font-semibold text-link'
                : 'border-transparent text-fg-muted hover:border-line-strong hover:text-heading'}"
              >{p.title}{#if p.advanced}<span class={badge}>Advanced</span>{/if}{#if statusOf(p.slug) === 'soon'}<span class={badge}>Soon</span>{/if}</a
            >
          </li>
        {/each}
      </ul>
    </div>
  {/each}
</nav>
