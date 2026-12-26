/**
 * What stays here of React's `views.ts`: the types, and `isViewModified`, whose `upgradeSchema` warns through this
 * package's `warnOnce` (silent in production builds, D43). The other view operations are in `@gridwise/core`.
 */
import type { GridConfig, GridView, ViewsState } from '../../types';
import { configsEqual, upgradeSchema } from './config';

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
