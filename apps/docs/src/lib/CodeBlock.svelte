<script lang="ts">
  import type { Snippet } from 'svelte';
  import { highlight } from './highlight';

  /**
   * Code with a copy button (React's CodeBlock). Fenced code in .svx pages arrives highlighted at build time as
   * `children` (vite.config.ts); code passed as a string (example sources) is highlighted in the browser on first use,
   * with shiki's light and dark themes at once, so a theme switch needs no re-highlight.
   */
  let { code, lang = 'svelte', children }: { code: string; lang?: string; children?: Snippet } = $props();

  let html = $state<string | null>(null);
  let copied = $state(false);

  $effect(() => {
    if (children) return;
    let cancelled = false;
    void highlight(code, lang).then((h) => {
      if (!cancelled) html = h;
    });
    return () => {
      cancelled = true;
    };
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => () => clearTimeout(timer));

  // No clipboard on an insecure origin, and a denied permission rejects: then nothing was copied and nothing says so.
  function copy() {
    navigator.clipboard
      ?.writeText(code)
      .then(() => {
        copied = true;
        clearTimeout(timer);
        timer = setTimeout(() => (copied = false), 1500);
      })
      .catch(() => {});
  }
</script>

<div class="group relative my-5 overflow-hidden rounded-2xl border border-line text-sm" data-code-block>
  <button
    type="button"
    onclick={copy}
    class="gw-glass absolute end-2 top-2 z-10 rounded-md border border-line px-2 py-1 text-xs font-medium text-heading opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100"
    >{copied ? 'Copied' : 'Copy'}</button
  >
  <!--
    The scrolling box takes the keyboard focus so long lines can be scrolled without a mouse (axe's
    scrollable-region-focusable), in place of the tabindex shiki puts on its <pre> (removed in highlight.ts and
    vite.config.ts: inside the compiled pages it warned once per block, and two tab stops per block is one too many).
  -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="overflow-auto focus-visible:-outline-offset-2 [&>pre]:p-4" tabindex="0">
    {#if children}{@render children()}{:else if html}{@html html}{:else}<pre class="bg-surface"><code>{code}</code></pre>{/if}
  </div>
</div>
