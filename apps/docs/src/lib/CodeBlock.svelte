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

  function copy() {
    void navigator.clipboard.writeText(code);
    copied = true;
    clearTimeout(timer);
    timer = setTimeout(() => (copied = false), 1500);
  }
</script>

<div class="group relative my-5 overflow-hidden rounded-2xl border border-line text-sm" data-code-block>
  <button
    type="button"
    onclick={copy}
    class="gw-glass absolute end-2 top-2 z-10 rounded-md border border-line px-2 py-1 text-xs font-medium text-heading opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100"
    >{copied ? 'Copied' : 'Copy'}</button
  >
  {#if children}
    <div class="overflow-auto [&>pre]:p-4">{@render children()}</div>
  {:else if html}
    <div class="overflow-auto [&>pre]:p-4">{@html html}</div>
  {:else}
    <pre class="overflow-auto bg-surface p-4"><code>{code}</code></pre>
  {/if}
</div>
