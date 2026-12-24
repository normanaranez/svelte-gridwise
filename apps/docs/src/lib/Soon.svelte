<script lang="ts">
  import type { Snippet } from 'svelte';
  import { reactUrl } from '../featureStatus';

  /**
   * An unfinished part of a ready page: what it is goes in `children`; `react` is the slug of React's page about it.
   * The featureStatus test checks every unfinished name a ready page mentions sits inside one of these.
   */
  let { react, children }: { react?: string; children: Snippet } = $props();
</script>

<div role="note" data-soon class="my-4 flex gap-3 rounded-lg border border-dashed border-line-strong bg-surface px-4 py-3 text-sm">
  <span class="mt-0.5 h-fit shrink-0 rounded-full border border-line px-1.5 text-[10px] font-semibold tracking-wide text-fg-muted uppercase">Soon</span>
  <div class="min-w-0">
    {@render children()}
    {#if react !== undefined}
      <a href={reactUrl(react)} class="text-link underline underline-offset-[3px]">How it works in the React grid</a>
    {/if}
  </div>
</div>
