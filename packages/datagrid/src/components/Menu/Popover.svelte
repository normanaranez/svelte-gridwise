<!--
  React's `Popover.tsx`: a positioned popover that traps Tab focus, closes on Escape or outside press, and returns
  focus to its anchor when it closes. It renders into the grid's portal element (`portal.ts`, D9).
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useGridUi } from '../GridContext';
  import { portal } from './portal';

  const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  let {
    open,
    anchor,
    onClose,
    container,
    children,
    class: className = '',
    role = 'dialog',
    label,
    placement = 'bottom-start',
    autoFocus = true,
  }: {
    open: boolean;
    anchor: HTMLElement | null;
    onClose: () => void;
    /** Element to render into; must be inside the grid root so theme variables apply. */
    container: HTMLElement | null;
    children: Snippet;
    class?: string;
    role?: 'dialog' | 'menu';
    label: string;
    placement?: 'bottom-start' | 'bottom-end';
    /** Focus the first focusable child on open (default true). */
    autoFocus?: boolean;
  } = $props();

  // Every grid menu goes through here, so `classNames.menu` applies to all of them.
  const ui = useGridUi();
  let el = $state<HTMLDivElement | null>(null);
  let pos = $state.raw<{ top: number; left: number } | null>(null);

  let place: (() => void) | undefined;

  // React's layout effect: place before paint, again next frame (the popover's own size is known then), and on
  // resize and any scroll.
  $effect.pre(() => {
    if (!open || !anchor) return;
    const a = anchor;
    let above = false;
    const run = () => {
      const r = a.getBoundingClientRect();
      const w = el?.offsetWidth ?? 220;
      const h = el?.offsetHeight ?? 200;
      const rtl = getComputedStyle(a).direction === 'rtl';
      const alignEnd = placement === 'bottom-end' ? !rtl : rtl;
      let left = alignEnd ? r.right - w : r.left;
      let top = r.bottom + 4;
      left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
      // Keep the side while the popover fits there, so it doesn't jump when its content changes.
      if (above ? r.top - h - 4 < 8 : top + h > window.innerHeight - 8) above = top + h > window.innerHeight - 8;
      if (above) top = Math.max(8, r.top - h - 4);
      pos = { top, left };
    };
    place = run;
    run();
    const raf = requestAnimationFrame(() => {
      // Its real size is known now: choose the side again.
      above = false;
      run();
    });
    window.addEventListener('resize', run);
    window.addEventListener('scroll', run, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', run);
      window.removeEventListener('scroll', run, true);
    };
  });

  // The content can grow while it is open (a second filter condition).
  $effect(() => {
    if (!el || typeof ResizeObserver === 'undefined') return;
    const resize = new ResizeObserver(() => place?.());
    resize.observe(el);
    return () => resize.disconnect();
  });

  // Focus in on open, back to the anchor on close.
  $effect(() => {
    if (!open) return;
    const a = anchor;
    const previous = (document.activeElement as HTMLElement | null) ?? a;
    if (!autoFocus) return () => (a ?? previous)?.focus?.();
    const focusIn = () => (el?.querySelector<HTMLElement>(FOCUSABLE) ?? el)?.focus();
    // Focus now, so a key pressed straight after opening (Escape) reaches the popover, and again next frame to win
    // over the grid's own rAF cell focus.
    focusIn();
    const id = requestAnimationFrame(focusIn);
    return () => {
      cancelAnimationFrame(id);
      (a ?? previous)?.focus?.();
    };
  });

  $effect(() => {
    if (!open) return;
    const a = anchor;
    const close = onClose;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (el?.contains(t) || a?.contains(t)) return;
      close();
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  });

  const onkeydown = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = Array.from(el?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (items.length === 0) return;
    const first = items[0] as HTMLElement;
    const last = items[items.length - 1] as HTMLElement;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  const stop = (e: Event) => e.stopPropagation();
</script>

<!-- The popover must be the only node of this block (portal.ts). -->
{#if open && container}<div
    bind:this={el}
    {@attach portal(() => container)}
    {role}
    aria-label={label}
    aria-modal={role === 'dialog' ? false : undefined}
    tabindex="-1"
    {onkeydown}
    onclick={stop}
    onpointerdown={stop}
    onmousedown={stop}
    ondblclick={stop}
    class="fixed z-50 min-w-48 rounded-dg bg-dg-menu p-1 text-dg-text shadow-dg-menu outline-none {ui.classNames.menu ?? ''} {className}"
    style:top="{pos?.top ?? -9999}px"
    style:left="{pos?.left ?? -9999}px"
  >
    {@render children()}
  </div>{/if}
