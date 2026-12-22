import type { GridConfig, GridView, ViewsState } from '../../types';
import { configsEqual, upgradeSchema } from './config';

let idCounter = 0;
export const createViewId = (): string =>
  `view-${Date.now().toString(36)}-${(idCounter++).toString(36)}`;

/* Pure view operations (unit-tested). Built-in (read-only) views are never changed. */

export function addView(state: ViewsState, name: string, config: GridConfig, id = createViewId()): ViewsState {
  return { ...state, views: [...state.views, { id, name, config }], activeViewId: id };
}

export function saveView(state: ViewsState, id: string, config: GridConfig): ViewsState {
  return {
    ...state,
    views: state.views.map((v) => (v.id === id && !v.readOnly ? { ...v, config } : v)),
  };
}

export function renameView(state: ViewsState, id: string, name: string): ViewsState {
  return { ...state, views: state.views.map((v) => (v.id === id && !v.readOnly ? { ...v, name } : v)) };
}

export function duplicateView(state: ViewsState, id: string, suffix = 'copy', newId = createViewId()): ViewsState {
  const source = state.views.find((v) => v.id === id);
  if (!source) return state;
  const copy: GridView = { id: newId, name: `${source.name} (${suffix})`, config: source.config };
  return { ...state, views: [...state.views, copy], activeViewId: newId };
}

export function deleteView(state: ViewsState, id: string): ViewsState {
  const view = state.views.find((v) => v.id === id);
  if (!view || view.readOnly) return state;
  return {
    views: state.views.filter((v) => v.id !== id),
    activeViewId: state.activeViewId === id ? null : state.activeViewId,
    defaultViewId: state.defaultViewId === id ? null : state.defaultViewId,
  };
}

export function setDefaultView(state: ViewsState, id: string | null): ViewsState {
  return { ...state, defaultViewId: id };
}

/**
 * Whether the config differs from what applying the active view would give. Applying merges the view over the current
 * config and then `normalize`s it (filling in columns added since the view was saved), so this does the same.
 */
export function isViewModified(state: ViewsState, config: GridConfig, normalize: (c: GridConfig) => GridConfig = (c) => c): boolean {
  const active = state.views.find((v) => v.id === state.activeViewId);
  if (!active) return false;
  const applied = normalize({ ...config, ...upgradeSchema(active.config as Record<string, unknown>) } as GridConfig);
  return !configsEqual(applied, config);
}

export interface ViewsApi {
  state: ViewsState;
  activeView: GridView | undefined;
  modified: boolean;
  apply: (id: string) => void;
  saveAsNew: (name: string) => void;
  saveActive: () => void;
  rename: (id: string, name: string) => void;
  duplicate: (id: string) => void;
  remove: (id: string) => void;
  setDefault: (id: string | null) => void;
  clearActive: () => void;
}
