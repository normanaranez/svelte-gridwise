<script lang="ts">
  import { GITHUB_URL, NPM_URL } from '../site';
  import Icon from './Icon.svelte';
  import { repoStats } from './repoStats.svelte';

  // React's RepoLinks: links to the npm package and the GitHub repo, with weekly downloads and stars.
  const stats = repoStats();
  const downloads = $derived(stats.current.downloads);
  const stars = $derived(stats.current.stars);

  const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
  const full = new Intl.NumberFormat('en-US');
  const linkClass =
    'flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-line px-2.5 text-heading transition-colors hover:bg-hover';
  const countClass = 'tabular-nums text-xs text-fg-muted';
</script>

<!-- The accessible name is built from the visible text plus hidden words, so it always contains what's on screen. -->
<div class="flex items-center gap-2">
  <a
    href={NPM_URL}
    target="_blank"
    rel="noreferrer"
    class={linkClass}
    title={downloads === undefined ? 'npm package' : `${full.format(downloads)} downloads last week`}
  >
    <Icon name="npm" /><span class="sr-only">npm package{downloads !== undefined ? ', ' : ''}</span>{#if downloads !== undefined}<span class={countClass}
        >{compact.format(downloads)}<span class="sr-only"> downloads last week</span></span
      >{/if}
  </a>
  <a
    href={GITHUB_URL}
    target="_blank"
    rel="noreferrer"
    class={linkClass}
    title={stars === undefined ? 'GitHub repository' : `${full.format(stars)} stars on GitHub`}
  >
    <Icon name="github" /><span class="sr-only">GitHub repository{stars !== undefined ? ', ' : ''}</span>{#if stars !== undefined}<span
        class="flex items-center gap-0.5 {countClass}"><Icon name="star" />{compact.format(stars)}<span class="sr-only"> stars</span></span
      >{/if}
  </a>
</div>
