<script lang="ts">
  import { GITHUB_URL, NPM_URL } from '../site';
  import Icon from './Icon.svelte';

  // React's RepoLinks without the download and star counts (fetched from npm and GitHub there); they come with the
  // overview page.
  const linkClass =
    'flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-line px-2.5 text-heading transition-colors hover:bg-hover';
</script>

<div class="flex items-center gap-2">
  <a href={NPM_URL} target="_blank" rel="noreferrer" class={linkClass} title="npm package">
    <Icon name="npm" /><span class="sr-only">npm package</span>
  </a>
  <a href={GITHUB_URL} target="_blank" rel="noreferrer" class={linkClass} title="GitHub repository">
    <Icon name="github" /><span class="sr-only">GitHub repository</span>
  </a>
</div>
