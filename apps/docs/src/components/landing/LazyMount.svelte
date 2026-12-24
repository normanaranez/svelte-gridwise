<!--
  Renders its content only once it comes near the viewport, so the overview's many live grids don't all mount (and
  cost CPU) on first load (React's LazyMount). The server and the first paint show a placeholder of the same height.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  let { height, label, children }: { height: number; label: string; children: Snippet } = $props();

  let mounted = $state(false);

  function observe(el: HTMLElement) {
    if (typeof IntersectionObserver === 'undefined') {
      mounted = true;
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          mounted = true;
          io.disconnect();
        }
      },
      { rootMargin: '400px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }
</script>

<div {@attach observe} style:min-height="{height}px">
  {#if mounted}
    {@render children()}
  {:else}
    <div class="ov-skeleton" style:height="{height}px" role="status" aria-label="Loading {label}"></div>
  {/if}
</div>
