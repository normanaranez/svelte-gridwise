<!--
  React's `components/Icons.tsx` (one function component per icon) as one component: `<Icon name="chevron-down" />`
  in place of `<IconChevronDown />` (D25). Same paths, same defaults (14px, 16-unit viewBox, 1.6 stroke, hidden from
  assistive technology); any other SVG attribute (`width`, `fill`, `class`) overrides the defaults as React's props do.
-->
<script lang="ts" module>
  export type IconName = 'arrow-up' | 'arrow-down' | 'filter' | 'menu' | 'grip' | 'close' | 'search' | 'columns' | 'download' | 'undo' | 'redo' | 'keyboard' | 'pin' | 'chevron-right' | 'chevron-down' | 'align-left' | 'align-center' | 'align-right' | 'views' | 'group' | 'pencil' | 'copy' | 'star' | 'trash' | 'check';
</script>

<script lang="ts">
  import type { SVGAttributes } from 'svelte/elements';

  let { name, ...rest }: { name: IconName } & SVGAttributes<SVGSVGElement> = $props();
</script>

<svg
  width="14"
  height="14"
  viewBox="0 0 16 16"
  fill="none"
  stroke="currentColor"
  stroke-width="1.6"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
  focusable="false"
  {...rest}
>
  {#if name === 'arrow-up'}<path d="M8 13V3M4 7l4-4 4 4" />
  {:else if name === 'arrow-down'}<path d="M8 3v10M4 9l4 4 4-4" />
  {:else if name === 'filter'}<path d="M2 3h12l-4.5 5.5V13l-3-1.5v-3z" />
  {:else if name === 'menu'}<circle cx="8" cy="3.5" r=".6" /><circle cx="8" cy="8" r=".6" /><circle cx="8" cy="12.5" r=".6" />
  {:else if name === 'grip'}<circle cx="6" cy="4" r=".5" /><circle cx="10" cy="4" r=".5" /><circle cx="6" cy="8" r=".5" /><circle cx="10" cy="8" r=".5" /><circle cx="6" cy="12" r=".5" /><circle cx="10" cy="12" r=".5" />
  {:else if name === 'close'}<path d="M4 4l8 8M12 4l-8 8" />
  {:else if name === 'search'}<circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" />
  {:else if name === 'columns'}<rect x="2" y="2.5" width="12" height="11" rx="1.5" /><path d="M6 2.5v11M10 2.5v11" />
  {:else if name === 'download'}<path d="M8 2v8M4.5 6.5L8 10l3.5-3.5M3 13.5h10" />
  {:else if name === 'undo'}<path d="M5 3L2 6l3 3" /><path d="M2 6h7.5a4 4 0 010 8H7" />
  {:else if name === 'redo'}<path d="M11 3l3 3-3 3" /><path d="M14 6H6.5a4 4 0 000 8H9" />
  {:else if name === 'keyboard'}<rect x="1.5" y="4" width="13" height="8" rx="1.5" /><path d="M4 7h.01M6.5 7h.01M9 7h.01M11.5 7h.01M5 9.5h6" />
  {:else if name === 'pin'}<path d="M6 2h4l-.5 4 2.5 2.5H4L6.5 6zM8 8.5V14" />
  {:else if name === 'chevron-right'}<path d="M6 3.5L10.5 8 6 12.5" />
  {:else if name === 'chevron-down'}<path d="M3.5 6L8 10.5 12.5 6" />
  {:else if name === 'align-left'}<path d="M2.5 4h11M2.5 8h7M2.5 12h9" />
  {:else if name === 'align-center'}<path d="M2.5 4h11M4.5 8h7M3.5 12h9" />
  {:else if name === 'align-right'}<path d="M2.5 4h11M6.5 8h7M4.5 12h9" />
  {:else if name === 'views'}<path d="M2 4.5h12M2 8h12M2 11.5h7" />
  {:else if name === 'group'}<path d="M2 3h12M4 7h10M4 11h10M2 3v8" />
  {:else if name === 'pencil'}<path d="M10.5 2.5l3 3L6 13H3v-3z" />
  {:else if name === 'copy'}<rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 3.5v-.5a1 1 0 0 0-1-1H3.5a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5" />
  {:else if name === 'star'}<path d="M8 2l1.8 3.7 4 .6-2.9 2.8.7 4L8 11.2 4.4 13.1l.7-4L2.2 6.3l4-.6z" />
  {:else if name === 'trash'}<path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.5h6.6L12 4" />
  {:else if name === 'check'}<path d="M3 8.5l3 3 7-7" />
  {/if}
</svg>
