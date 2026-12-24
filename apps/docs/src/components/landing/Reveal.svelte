<!--
  Fades and lifts its content in the first time it scrolls into view (React's Reveal); `delay` staggers siblings. Other
  attributes (`class`, `aria-labelledby`…) go on the element. Prerendered HTML is already on screen when the page
  hydrates, so, as React's `.gw-prerendered` rule does, nothing fades on the first page: only after a client navigation.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { theme } from '#lib/theme.svelte.ts';

  let {
    as = 'div',
    delay = 0,
    class: className = '',
    children,
    ...rest
  }: { as?: string; delay?: number; class?: string; children: Snippet } & HTMLAttributes<HTMLElement> = $props();

  // The theme starts when the root layout mounts: false while the first page hydrates, true on later navigations.
  const animate = theme.started;
  let shown = $state(!animate);

  function observe(el: HTMLElement) {
    if (shown) return;
    if (typeof IntersectionObserver === 'undefined') {
      shown = true;
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          shown = true;
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }
</script>

<svelte:element this={as} {@attach observe} {...rest} class="gw-reveal {shown ? 'is-visible' : ''} {className}" style:--d={delay}>
  {@render children()}
</svelte:element>
