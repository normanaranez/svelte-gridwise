import type { IconName } from '../Icon.svelte';

/** React's `Menu.tsx` types and helpers, shared by `Menu.svelte` and `MenuList.svelte`. */

export interface MenuEntry {
  id: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  /** Display string for the shortcut, e.g. `⌘⇧L`. */
  shortcut?: string;
  separatorBefore?: boolean;
  icon?: IconName;
  checked?: boolean;
}

/** Moves focus between menu items with the arrow, Home and End keys. */
export function onMenuKeyDown(e: KeyboardEvent & { currentTarget: HTMLElement }) {
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])'));
  const i = items.indexOf(document.activeElement as HTMLElement);
  let next: HTMLElement | undefined;
  if (e.key === 'ArrowDown') next = items[(i + 1) % items.length];
  else if (e.key === 'ArrowUp') next = items[(i - 1 + items.length) % items.length];
  else if (e.key === 'Home') next = items[0];
  else if (e.key === 'End') next = items[items.length - 1];
  if (next) {
    e.preventDefault();
    next.focus();
  }
}
