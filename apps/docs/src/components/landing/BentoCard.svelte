<!--
  React's local `Card` in Bento.tsx (a Svelte component needs its own file): body text in `children`, a live demo in
  `demo`. A card linking a page that is still coming soon says so with a Soon badge.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { statusOf } from '../../featureStatus';
  import { href } from '#lib/href.ts';
  import Reveal from './Reveal.svelte';

  type IconName = 'rows' | 'filter' | 'palette' | 'ts' | 'bolt' | 'a11y' | 'group' | 'copy';
  let {
    icon,
    title,
    class: className = '',
    delay,
    to,
    children,
    demo,
  }: { icon: IconName; title: string; class?: string; delay: number; to?: string; children: Snippet; demo?: Snippet } = $props();

  const soon = $derived(to !== undefined && statusOf(to.replace(/^\//, '')) === 'soon');
</script>

<Reveal as="article" {delay} class="ov-card {className}">
  <div class="ov-card-body">
    <span class="ov-icon">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        {#if icon === 'rows'}
          <path d="M4 6h16M4 12h16M4 18h10" />
        {:else if icon === 'filter'}
          <path d="M4 5h16l-6 7v6l-4 2v-8z" />
        {:else if icon === 'palette'}
          <path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.6 0-1.2-1-1.4-1-2.4s.8-1.5 1.8-1.5H17a4 4 0 0 0 4-4c0-4.7-4-8.5-9-8.5z" />
          <circle cx="7.5" cy="11" r="1" />
          <circle cx="10.5" cy="7" r="1" />
          <circle cx="15" cy="7.5" r="1" />
        {:else if icon === 'ts'}
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <path d="M8 11h5M10.5 11v6M18 11.5c-.5-.6-1.2-.8-2-.6-1 .3-1.2 1.6-.3 2l1.4.6c.9.4.7 1.8-.4 2-.8.2-1.6-.1-2.1-.7" />
        {:else if icon === 'bolt'}
          <path d="M13 3 5 14h6l-1 7 8-11h-6z" />
        {:else if icon === 'a11y'}
          <circle cx="12" cy="4.5" r="1.5" />
          <path d="M5 8.5 12 10l7-1.5M12 10v4m0 0-3 6m3-6 3 6" />
        {:else if icon === 'group'}
          <path d="M4 5h6M4 5v14M4 12h6M4 19h6M14 5h6M14 12h6M14 19h6" />
        {:else}
          <rect x="8" y="8" width="12" height="12" rx="2" />
          <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
        {/if}
      </svg>
    </span>
    <h3>
      {#if to}<a href={href(to)} class="hover:text-link">{title}</a>{:else}{title}{/if}
      {#if soon}<span class="ms-1 rounded-full border border-line px-1.5 align-middle text-[10px] font-semibold tracking-wide text-fg-muted uppercase">Soon</span>{/if}
    </h3>
    <div class="mt-1.5 text-[0.925rem] leading-relaxed text-fg-muted">{@render children()}</div>
  </div>
  {#if demo}<div class="ov-card-demo">{@render demo()}</div>{/if}
</Reveal>
