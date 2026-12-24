import { createHotkeysAttachment, type CreateHotkeyDefinition } from '@tanstack/svelte-hotkeys';
import type { Attachment } from 'svelte/attachments';
import type { GridHotkeyAction, HotkeysOptions } from '../../types';

/** Default shortcut for each configurable action. */
export const defaultHotkeys: Readonly<Record<GridHotkeyAction, string>> = {
  copy: 'Mod+C',
  paste: 'Mod+V',
  selectAll: 'Mod+A',
  toggleRowSelection: 'Space',
  focusSearch: 'Mod+F',
  openFilter: 'Alt+ArrowDown',
  alignLeft: 'Mod+Shift+L',
  alignCenter: 'Mod+Shift+C',
  alignRight: 'Mod+Shift+R',
  cyclePin: 'Mod+Shift+P',
  toggleSidebar: 'Mod+B',
  undo: 'Mod+Z',
  redo: 'Mod+Shift+Z',
  export: 'Mod+E',
  help: 'Shift+/',
  toggleExpand: 'Alt+Enter',
  clearCells: 'Delete',
  fillDown: 'Mod+D',
};

/** Resolved bindings: defaults merged with overrides; `null` disables an action. */
export function resolveHotkeys(options?: HotkeysOptions): Partial<Record<GridHotkeyAction, string>> {
  const out: Partial<Record<GridHotkeyAction, string>> = {};
  for (const action of Object.keys(defaultHotkeys) as GridHotkeyAction[]) {
    const override = options?.bindings?.[action];
    if (override === null) continue;
    out[action] = override ?? defaultHotkeys[action];
  }
  return out;
}

export type NavigationKey =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'home'
  | 'end'
  | 'pageUp'
  | 'pageDown'
  | 'gridStart'
  | 'gridEnd'
  /** Enter: toggles a group row, or starts editing an editable cell. */
  | 'activate'
  /** F2: starts editing. */
  | 'edit'
  /** Backspace: starts editing with an empty value (or clears a multi-cell range). */
  | 'editEmpty'
  /** Escape: clears a save error on the focused cell. */
  | 'escape';

export interface GridHotkeyHandlers {
  navigate: (key: NavigationKey, extend: boolean) => void;
  actions: Partial<Record<GridHotkeyAction, () => void>>;
  /** Whether a column is editable. Without one, the editing keys (F2, Backspace, Escape) aren't handled. */
  editable?: boolean;
}

const EDITING_KEYS = new Set<NavigationKey>(['edit', 'editEmpty', 'escape']);

/** Fixed navigation keys (not configurable). */
const NAVIGATION: [string, NavigationKey, boolean][] = [
  ['ArrowUp', 'up', false],
  ['ArrowDown', 'down', false],
  ['ArrowLeft', 'left', false],
  ['ArrowRight', 'right', false],
  ['Shift+ArrowUp', 'up', true],
  ['Shift+ArrowDown', 'down', true],
  ['Shift+ArrowLeft', 'left', true],
  ['Shift+ArrowRight', 'right', true],
  ['Home', 'home', false],
  ['End', 'end', false],
  ['PageUp', 'pageUp', false],
  ['PageDown', 'pageDown', false],
  ['Mod+Home', 'gridStart', false],
  ['Mod+End', 'gridEnd', false],
  ['Enter', 'activate', false],
  ['F2', 'edit', false],
  ['Backspace', 'editEmpty', false],
  ['Escape', 'escape', false],
];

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
