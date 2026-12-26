import { EDITING_KEYS, NAVIGATION, resolveHotkeys, type NavigationKey } from '@gridwise/core';
import { createHotkeysAttachment, type CreateHotkeyDefinition } from '@tanstack/svelte-hotkeys';
import type { Attachment } from 'svelte/attachments';
import type { GridHotkeyAction, HotkeysOptions } from '../../types';

export interface GridHotkeyHandlers {
  navigate: (key: NavigationKey, extend: boolean) => void;
  actions: Partial<Record<GridHotkeyAction, () => void>>;
  /** Whether a column is editable. Without one, the editing keys (F2, Backspace, Escape) aren't handled. */
  editable?: boolean;
}

/** Actions only the body answers: they act on cells, so a key in the header or toolbar leaves them alone. */
const BODY_ONLY = new Set<GridHotkeyAction>(['toggleRowSelection', 'copy', 'selectAll', 'paste', 'clearCells', 'fillDown']);

type Hotkey = Extract<CreateHotkeyDefinition, { hotkey: unknown; options?: unknown }>['hotkey'];

/**
 * React's `useGridHotkeys`, as two element-scoped attachments (D11): `root` for the grid's actions and `body` for
 * navigation and the cell actions, so the shortcuts never fire elsewhere on the page. Typing in inputs (search,
 * filters) is ignored. Options and handlers are getters, read when the definitions are rebuilt.
 */
export function useGridHotkeys(
  options: () => HotkeysOptions | undefined,
  handlers: () => GridHotkeyHandlers,
  bodyEl: () => HTMLElement | null,
): { root: Attachment<HTMLElement>; body: Attachment<HTMLElement> } {
  // Keys from inside one of this grid's detail panels belong to the panel (a form, a nested grid). Hotkeys share one
  // listener, so the grid checks this itself, and leaves such keys' default action alone.
  const run = (fn: () => void) => (event: KeyboardEvent) => {
    const panel = (event.target as Element | null)?.closest?.('[data-dg-detail]');
    if (panel && bodyEl()?.contains(panel)) return;
    // A row's drag grip handles its own keys (Space lifts the row).
    if ((event.target as Element | null)?.closest?.('[data-dg-drag-handle]')) return;
    event.preventDefault();
    fn();
  };

  const definitions = (forBody: boolean): CreateHotkeyDefinition[] => {
    const opts = options();
    const h = handlers();
    const enabled = opts?.enabled !== false;
    const bindings = resolveHotkeys(opts);
    const out: CreateHotkeyDefinition[] = [];
    if (forBody) {
      for (const [hotkey, key, extend] of NAVIGATION) {
        if (!h.editable && EDITING_KEYS.has(key)) continue;
        out.push({
          hotkey: hotkey as Hotkey,
          callback: run(() => handlers().navigate(key, extend)),
          options: { enabled, ignoreInputs: true, preventDefault: false, meta: { name: `navigate:${key}` } },
        } as CreateHotkeyDefinition);
      }
    }
    for (const action of Object.keys(bindings) as GridHotkeyAction[]) {
      const hotkey = bindings[action];
      if (!hotkey || !h.actions[action] || BODY_ONLY.has(action) !== forBody) continue;
      out.push({
        hotkey: hotkey as Hotkey,
        // The latest handler, as React's re-registered callback would be.
        callback: run(() => handlers().actions[action]?.()),
        options: { enabled, ignoreInputs: true, preventDefault: false, conflictBehavior: 'allow', meta: { name: action } },
      } as CreateHotkeyDefinition);
    }
    return out;
  };

  return { root: createHotkeysAttachment(() => definitions(false)), body: createHotkeysAttachment(() => definitions(true)) };
}
