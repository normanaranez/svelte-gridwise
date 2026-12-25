<!--
  React's site/FrameworkSwitcher: one button showing this site's framework; it opens a list of every framework (from
  FRAMEWORKS, so adding one needs no change here), each linking to the page you're on in that framework's docs. The
  sites share their paths.
-->
<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import FrameworkIcon from '../../components/landing/FrameworkIcon.svelte';
  import { CURRENT_FRAMEWORK, FRAMEWORKS } from '../frameworks';

  let { class: className = '', align = 'start' }: { class?: string; align?: 'start' | 'end' } = $props();

  const current = FRAMEWORKS.find((f) => f.id === CURRENT_FRAMEWORK)!;
  const listId = $props.id();

  const pathname = $derived(page.url.pathname);
  // Open for one path only, so navigating (the list's own link included) closes it.
  let openOn = $state<string | null>(null);
  const open = $derived(openOn === pathname);
  const setOpen = (next: boolean) => (openOn = next ? pathname : null);
  // The other sites have the same paths without this site's base path ('/svelte-gridwise' on GitHub Pages).
  const base = resolve('/').replace(/\/$/, '');
  const path = $derived(pathname.slice(base.length).replace(/^\//, '') + page.url.hash);

  let root = $state<HTMLElement>();
  let button = $state<HTMLButtonElement>();

  $effect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root?.contains(e.target as Node)) openOn = null;
    };
    // On the document, because clicking the list's own text leaves focus on the body; in the capture phase, so
    // stopping it keeps a drawer around the switcher from closing too.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      openOn = null;
      button?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey, true);
    };
  });

  function onfocusout(e: FocusEvent) {
    // Only when focus moves to something else: clicking the list's own text blurs to nothing (outside clicks are
    // handled on pointerdown).
    const next = e.relatedTarget as Node | null;
    if (open && next && !root?.contains(next)) setOpen(false);
  }

  const item = 'flex items-center gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-hover';
</script>

<nav bind:this={root} aria-label="Framework" class="relative {className}" {onfocusout}>
  <button
    bind:this={button}
    type="button"
    aria-expanded={open}
    aria-controls={listId}
    title="Switch framework"
    onclick={() => setOpen(!open)}
    class="flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-line bg-page px-2.5 text-sm font-semibold text-heading transition-colors hover:bg-hover"
  >
    <FrameworkIcon id={current.id} size={16} />
    {current.name}
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false" class="text-fg-muted transition-transform {open ? 'rotate-180' : ''}">
      <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  </button>
  {#if open}
    <div id={listId} class="absolute top-full z-50 mt-2 w-64 rounded-xl border border-line bg-page p-1.5 shadow-lg {align === 'end' ? 'end-0' : 'start-0'}">
      <p class="px-2.5 pt-1.5 pb-2 text-xs font-bold tracking-wider text-fg-muted uppercase">GridWise for</p>
      <ul class="flex flex-col gap-0.5">
        {#each FRAMEWORKS as f (f.id)}
          {const isCurrent = $derived(f.id === CURRENT_FRAMEWORK)}
          {#snippet body()}
            <FrameworkIcon id={f.id} size={20} />
            <span class="flex min-w-0 flex-col">
              <span class="text-sm font-semibold text-heading">{f.name}</span>
              <span class="truncate font-mono text-[11px] text-fg-muted">{f.pkg}</span>
            </span>
            {#if isCurrent}
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false" class="ms-auto text-link">
                <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            {/if}
          {/snippet}
          <li>
            {#if isCurrent}
              <a href={pathname + page.url.hash} aria-current="page" class="{item} bg-hover" onclick={() => setOpen(false)}>{@render body()}</a>
            {:else}
              <a href={f.docs + path} class={item}>{@render body()}</a>
            {/if}
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</nav>
