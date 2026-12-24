<script lang="ts">
  import { afterNavigate } from '$app/navigation';

  // React's Toc: the h2/h3 of the page (mdsvex gives them ids), read from the DOM a frame after each navigation. It
  // starts empty on the server and while hydrating, so it never renders differently from the prerendered HTML.
  let headings = $state<{ id: string; text: string; level: number }[]>([]);
  let frame = 0;

  afterNavigate(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const els = Array.from(document.querySelectorAll<HTMLElement>('article h2[id], article h3[id]'));
      headings = els.map((el) => ({ id: el.id, text: el.textContent ?? '', level: el.tagName === 'H2' ? 2 : 3 }));
    });
  });
  $effect(() => () => cancelAnimationFrame(frame));
</script>

{#if headings.length >= 2}
  <nav aria-label="On this page" class="sticky top-24 hidden max-h-[calc(100vh-7rem)] w-56 shrink-0 overflow-auto text-sm xl:block">
    <p class="mb-3 text-xs font-bold tracking-wider text-heading uppercase">On this page</p>
    <ul class="space-y-2 border-s border-line">
      {#each headings as h (h.id)}
        <li class={h.level === 3 ? 'ps-6' : 'ps-3'}>
          <a href="#{h.id}" class="-ms-px block text-fg-muted transition-colors hover:text-heading">{h.text}</a>
        </li>
      {/each}
    </ul>
  </nav>
{/if}
