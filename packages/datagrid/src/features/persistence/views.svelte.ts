/**
 * Saved views state (React's `useViews`). The pure operations live in `views.ts`, which copied modules import (D22);
 * this file adds the stateful part and re-exports them, so callers import one module.
 */
import { untrack } from 'svelte';
import type { GridConfig, GridConfigInput, GridView, ViewsState } from '../../types';
import type { StorageAdapter } from '../../types';
import { parseConfig } from './config';
import { handler, read, type MaybeGetter } from '../../core/getter';
import {
  addView,
  deleteView,
  duplicateView,
  isViewModified,
  renameView,
  saveView,
  setDefaultView,
} from './views';

export * from './views';

export const VIEWS_KEY = 'views';

/** Only user views and the active/default ids are stored; built-ins come from props. */
function serializeViews(state: ViewsState): string {
  return JSON.stringify({
    views: state.views.filter((v) => !v.readOnly),
    activeViewId: state.activeViewId,
    defaultViewId: state.defaultViewId,
  });
}

function parseViews(json: string | null): Partial<ViewsState> {
  const raw = json ? parseConfig(json) : null;
  if (typeof raw !== 'object' || raw === null) return {};
  const r = raw as Record<string, unknown>;
  const views = Array.isArray(r.views)
    ? r.views.filter(
        (v): v is GridView =>
          typeof v === 'object' && v !== null && typeof (v as GridView).id === 'string' && typeof (v as GridView).name === 'string',
      )
    : [];
  return {
    views,
    activeViewId: typeof r.activeViewId === 'string' ? r.activeViewId : null,
    defaultViewId: typeof r.defaultViewId === 'string' ? r.defaultViewId : null,
  };
}

export interface ViewsApi {
  readonly state: ViewsState;
  readonly activeView: GridView | undefined;
  readonly modified: boolean;
  apply: (id: string) => void;
  saveAsNew: (name: string) => void;
  saveActive: () => void;
  rename: (id: string, name: string) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
  setDefault: (id: string | null) => void;
  clearActive: () => void;
}

export interface ViewsOptions {
  builtIn?: GridView[];
  storage?: StorageAdapter;
  storageKey?: string;
  config: GridConfig;
  applyConfig: (config: GridConfigInput) => void;
  copySuffix: string;
  /** What applying a config does to it beyond merging (sanitizing against the current columns). */
  normalize?: (config: GridConfig) => GridConfig;
}

export function useViews(options: MaybeGetter<ViewsOptions>): ViewsApi {
  // Each option through its own derived: a getter rebuilds the options object, and the storage load, the built-in list
  // and "modified" must re-run only when their own input changes (an app rendering `state` would loop otherwise).
  const storage = $derived(read(options).storage);
  const key = $derived.by(() => {
    const storageKey = read(options).storageKey;
    return storageKey ? `${storageKey}:${VIEWS_KEY}` : VIEWS_KEY;
  });
  const builtIn = $derived(read(options).builtIn);
  const config = $derived(read(options).config);
  const builtInViews = $derived((builtIn ?? []).map((v) => ({ ...v, readOnly: true })));

  let userState = $state.raw<ViewsState>({ views: [], activeViewId: null, defaultViewId: null });
  // A ref in React: nothing renders from it. React starts it at `!storage`; reading options here would be eager, and
  // `loaded` only gates writes when there is storage, so it starts false and the load sets it.
  let loaded = false;

  const state: ViewsState = $derived({ ...userState, views: [...builtInViews, ...userState.views.filter((v) => !v.readOnly)] });

  // Effects never run on the server, so storage is read only in the browser.
  $effect(() => {
    const adapter = storage;
    const storeKey = key;
    if (!adapter) return;
    let cancelled = false;
    const apply = (json: string | null) => {
      if (cancelled) return;
      const parsed = parseViews(json);
      userState = { ...userState, ...parsed, views: parsed.views ?? userState.views };
      loaded = true;
    };
    // Only the adapter and key re-run the load; a sync result writes `userState`, which must not subscribe the effect.
    untrack(() => {
      const result = adapter.get(storeKey);
      if (result instanceof Promise) result.then(apply, () => apply(null));
      else apply(result);
    });
    return () => {
      cancelled = true;
    };
  });

  const change = (fn: (s: ViewsState) => ViewsState) => {
    const next = fn({ ...userState, views: [...builtInViews, ...userState.views] });
    if (storage && loaded) void storage.set(key, serializeViews(next));
    userState = { ...next, views: next.views.filter((v) => !v.readOnly) };
  };

  // Sanitizing and comparing configs isn't free: only when the views or the config change.
  const modified = $derived(isViewModified(state, config, read(options).normalize));

  return {
    get state() {
      return state;
    },
    get activeView() {
      return state.views.find((v) => v.id === state.activeViewId);
    },
    get modified() {
      return modified;
    },
    // Actions run untracked (D27): one called from an app's `$effect` must not subscribe it to the list it changes.
    apply: handler((id: string) => {
      const view = state.views.find((v) => v.id === id);
      if (!view) return;
      read(options).applyConfig(view.config);
      change((s) => ({ ...s, activeViewId: id }));
    }),
    saveAsNew: handler((name: string) => change((s) => addView(s, name, config))),
    saveActive: handler(() => {
      if (state.activeViewId) change((s) => saveView(s, s.activeViewId as string, config));
    }),
    rename: handler((id: string, name: string) => change((s) => renameView(s, id, name))),
    duplicate: handler((id: string) => change((s) => duplicateView(s, id, read(options).copySuffix))),
    remove: handler((id: string) => change((s) => deleteView(s, id))),
    setDefault: handler((id: string | null) => change((s) => setDefaultView(s, id))),
    clearActive: handler(() => change((s) => ({ ...s, activeViewId: null }))),
  };
}
