import type { Attachment } from 'svelte/attachments';

/**
 * Moves the element into the grid's portal element (React's `createPortal(…, ui.portal)`, D9), so menus and popovers
 * escape the header's clipping while staying inside the root, where the theme variables apply.
 *
 * Svelte removes a block's DOM by walking siblings from its first node to its last, and only then tears attachments
 * down. A moved element must therefore be the only node of its own block (`{#if open}<div {@attach portal(…)}>`), so
 * that block's walk starts and ends on it, and the block it sits in holds just the `{#if}` anchor. When that outer
 * block goes, the teardown below removes the element from the portal.
 */
export function portal(target: () => HTMLElement | null): Attachment<HTMLElement> {
  return (node) => {
    const el = target();
    if (!el) return;
    el.appendChild(node);
    return () => node.remove();
  };
}
