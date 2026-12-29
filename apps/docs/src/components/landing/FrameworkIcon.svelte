<!-- Simplified framework marks in their brand colours (React's site/FrameworkIcon, plus Svelte's and Solid's). -->
<script lang="ts">
  import type { FrameworkId } from '#lib/frameworks.ts';

  let { id, size = 16 }: { id: FrameworkId; size?: number } = $props();
  const VIEWBOX: Record<FrameworkId, string> = { react: '-12 -12 24 24', vue: '0 0 24 21', angular: '0 0 24 24', svelte: '0 0 24 24', solid: '0 0 24 24' };
</script>

<svg viewBox={VIEWBOX[id]} width={size} height={size} aria-hidden="true" focusable="false" class="shrink-0">
  {#if id === 'react'}
    <g fill="none" stroke="#149ECA" stroke-width="1.3">
      <circle r="2" fill="#149ECA" stroke="none" />
      <ellipse rx="10.5" ry="4.2" />
      <ellipse rx="10.5" ry="4.2" transform="rotate(60)" />
      <ellipse rx="10.5" ry="4.2" transform="rotate(120)" />
    </g>
  {:else if id === 'vue'}
    <path fill="#41B883" d="M14.8 0 12 4.8 9.2 0H0l12 20.8L24 0z" />
    <path fill="#35495E" d="M14.8 0 12 4.8 9.2 0H4.8L12 12.5 19.2 0z" />
  {:else if id === 'angular'}
    <path fill="#DD0031" d="M12 1 2 4.6l1.5 13.2L12 22.5l8.5-4.7L22 4.6z" />
    <path fill="#fff" d="M12 3.6 5.8 17.4h2.3l1.2-3.1h5.4l1.2 3.1h2.3zm-1.8 8.9L12 8.2l1.8 4.3z" />
  {:else if id === 'svelte'}
    <path
      fill="#FF3E00"
      d="M19.9 3.2c-2.2-3.1-6.5-4.1-9.6-2.1L4.9 4.6a6.2 6.2 0 0 0-2.8 4.1 6.5 6.5 0 0 0 .6 4.2 6.2 6.2 0 0 0-.9 2.3 6.6 6.6 0 0 0 1.1 5c2.2 3.1 6.5 4.1 9.6 2.1l5.4-3.5a6.2 6.2 0 0 0 2.8-4.1 6.5 6.5 0 0 0-.6-4.2 6.2 6.2 0 0 0 .9-2.3 6.6 6.6 0 0 0-1.1-5z"
    />
    <path
      fill="#fff"
      d="M10 20.6a4.3 4.3 0 0 1-4.6-1.7 4 4 0 0 1-.7-3l.1-.5.1-.3.3.2a7.1 7.1 0 0 0 2.1 1l.2.1v.2a1.2 1.2 0 0 0 .2.8 1.3 1.3 0 0 0 1.4.5 1.2 1.2 0 0 0 .3-.1l5.4-3.5a1.1 1.1 0 0 0 .5-.7 1.2 1.2 0 0 0-.2-.9 1.3 1.3 0 0 0-1.4-.5 1.2 1.2 0 0 0-.3.1l-2.1 1.3a4 4 0 0 1-1.1.5 4.3 4.3 0 0 1-4.6-1.7 4 4 0 0 1-.7-3 3.7 3.7 0 0 1 1.7-2.5l5.4-3.5a4 4 0 0 1 1.1-.5 4.3 4.3 0 0 1 4.6 1.7 4 4 0 0 1 .7 3l-.1.5-.1.3-.3-.2a7.1 7.1 0 0 0-2.1-1l-.2-.1v-.2a1.2 1.2 0 0 0-.2-.8 1.3 1.3 0 0 0-1.4-.5 1.2 1.2 0 0 0-.3.1L8.5 9.7a1.1 1.1 0 0 0-.5.7 1.2 1.2 0 0 0 .2.9 1.3 1.3 0 0 0 1.4.5 1.2 1.2 0 0 0 .3-.1l2.1-1.3a4 4 0 0 1 1.1-.5 4.3 4.3 0 0 1 4.6 1.7 4 4 0 0 1 .7 3 3.7 3.7 0 0 1-1.7 2.5l-5.4 3.5a4 4 0 0 1-1.3.5z"
    />
  {:else}
    <path fill="#76B3E1" d="M22 6.6S15.4 1.7 10.3 2.8l-.4.1c-.8.2-1.4.6-1.8 1.1L5.8 8l4 .7c1.7 1.1 3.9 1.6 5.9 1.2l4.4.9z" />
    <path fill="#2C4F7C" d="M9.7 8.1l-.4.1c-2.2.6-2.8 2.7-1.7 4.5 1.2 1.7 3.8 2.6 5.9 2l7.7-2.6S15.7 6.9 9.7 8.1z" />
    <path fill="#518AC8" d="M19.3 13.8a5.2 5.2 0 0 0-5.6-1.8L6 14.5 3.6 18.8l13.9 2.3 2.5-4.4c.5-.9.4-1.9-.7-2.9z" />
    <path fill="#335D92" d="M16.9 18.1a5.2 5.2 0 0 0-5.6-1.8l-7.7 2.5s6.6 4.9 11.7 3.8l.4-.1c2.2-.6 2.8-2.7 1.2-4.4z" />
  {/if}
</svg>
