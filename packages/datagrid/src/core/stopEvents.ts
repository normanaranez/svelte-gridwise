import type { Attachment } from 'svelte/attachments';

/**
 * Stops events at this element with native listeners. Svelte delegates `onpointerdown`, `onkeydown` and the like to the
 * root, so their `stopPropagation()` runs after native listeners on ancestors have fired, such as dnd-kit's pointer and
 * keyboard sensors on a header (a press on the resize handle, or Space on a header button, would lift the column).
 * React's synthetic `stopPropagation` reaches those listeners in time because dnd-kit's are synthetic props there.
 */
export function stopEvents(...types: (keyof HTMLElementEventMap)[]): Attachment<HTMLElement> {
  return (node) => {
    const stop = (e: Event) => e.stopPropagation();
    for (const type of types) node.addEventListener(type, stop);
    return () => {
      for (const type of types) node.removeEventListener(type, stop);
    };
  };
}
