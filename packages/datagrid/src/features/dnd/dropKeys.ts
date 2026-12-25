/**
 * Keys a sortable handles before dnd-kit does. React's header `onKeyDown` runs before `@dnd-kit/core`'s document
 * listener, so Enter on a lifted column both sorts it and drops it. `@dnd-kit/dom` listens on the document in the
 * capture phase and prevents the key, so the header's handler runs from a window capture listener, which comes first
 * (Phase 7 audit M1). One drag context shares one listener, added while any sortable is registered, and hands each key
 * to the handler of the element it was pressed on (Phase 8: one listener per header cell ran on every key press).
 */
import { getContext, setContext } from 'svelte';

type KeyHandler = (e: KeyboardEvent) => void;
/** Registers `handler` for keys pressed on `el`; returns the cleanup (an attachment's shape). */
export type RegisterDropKeys = (el: HTMLElement, handler: KeyHandler) => (() => void) | undefined;

export function createDropKeys(): RegisterDropKeys {
  const handlers = new Map<EventTarget, KeyHandler>();
  let win: Window | null = null;
  const onKey = (e: KeyboardEvent) => {
    if (e.target) handlers.get(e.target)?.(e);
  };
  return (el, handler) => {
    const view = el.ownerDocument.defaultView;
    if (!view) return;
    handlers.set(el, handler);
    if (!win) {
      win = view;
      win.addEventListener('keydown', onKey, true);
    }
    return () => {
      handlers.delete(el);
      if (handlers.size === 0 && win) {
        win.removeEventListener('keydown', onKey, true);
        win = null;
      }
    };
  };
}

const KEY = Symbol('dgDropKeys');

/** Shares one key listener between the sortables of a drag context. */
export function setDropKeys(): void {
  setContext(KEY, createDropKeys());
}

/** The drag context's key registry; a sortable outside one gets its own. */
export function useDropKeys(): RegisterDropKeys {
  return getContext<RegisterDropKeys | undefined>(KEY) ?? createDropKeys();
}
