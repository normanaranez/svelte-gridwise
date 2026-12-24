<!-- A number that flashes mint (up) or blue (down) for a moment when its row ticks (LiveMarket.tsx's `Flash`). -->
<script lang="ts">
  import type { Quote } from './market';

  const FLASH_MS = 700;
  let { quote, text }: { quote: Quote; text: string } = $props();

  let el: HTMLSpanElement | undefined = $state();
  let first = true;
  $effect(() => {
    const { at, dir } = quote;
    void at;
    // No flash on first mount, so rows scrolling into view stay calm.
    if (first) {
      first = false;
      return;
    }
    if (dir === 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tone = dir > 0 ? 'up' : 'down';
    el?.animate([{ backgroundColor: `var(--ov-${tone}-wash)`, color: `var(--ov-${tone})` }, {}], { duration: FLASH_MS, easing: 'ease-out' });
  });
</script>

<span bind:this={el} class="ov-flash">{text}</span>
