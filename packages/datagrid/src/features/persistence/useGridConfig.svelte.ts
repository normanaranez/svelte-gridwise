/**
 * The grid's layout state and its undo timeline (React's `useGridConfig`).
 *
 * Svelte reads are live, so the refs React keeps beside its state (`currentRef`, the history stacks) become plain
 * variables, and a `version` counter stands in for React's `forceHistoryRender` so `canUndo`/`canRedo` stay reactive.
 */
import { untrack } from 'svelte';
import { createDebouncer } from '@tanstack/svelte-pacer';
import type { ConfigChangeMeta, GridConfig, GridConfigInput, StorageAdapter } from '../../types';
import {
  createDefaultConfig,
  migrateConfig,
  upgradeSchema,
  parseConfig,
  sanitizeConfig,
  stableStringify,
  type ConfigDefaults,
  type MigrateFn,
} from '@gridwise/core';
import { handler, read, type MaybeGetter } from '../../core/getter';

export interface UseGridConfigOptions {
  defaults: ConfigDefaults;
  initialConfig?: Partial<GridConfig>;
  /** Controlled config. When set, the grid never stores config itself. */
  config?: GridConfigInput;
  onConfigChange?: (config: GridConfig, change: ConfigChangeMeta) => void;
  storage?: StorageAdapter;
  storageKey?: string;
  migrate?: MigrateFn;
  historyLimit?: number;
  persistWait?: number;
  /** Shared counter that orders layout and edit history on one timeline. */
  nextSeq?: () => number;
  /** Called when a new layout step is recorded (edit redo is cleared then too). */
  onPush?: () => void;
}

export interface UpdateOptions {
  /** Skip the undo history (e.g. transient state). */
  history?: boolean;
  /** Consecutive updates with the same key within 1s form one undo step (e.g. a resize drag). */
  coalesceKey?: string;
}

/** The grid's layout state (`grid.configApi`). Undo and redo live in `grid.history`, which also covers edits. */
export interface GridConfigApi {
  /** The current layout: column order, sizes, visibility, pinning, sorting, filters and more. */
  readonly config: GridConfig;
  /** The layout `reset` returns to. */
  readonly defaultConfig: GridConfig;
  /** Changes the layout and records an undo step (unless `options.history` is false). */
  update: (updater: (config: GridConfig) => GridConfig, change: ConfigChangeMeta, options?: UpdateOptions) => void;
  /** Replaces part of the layout; the result is checked against the current columns. */
  setConfig: (config: Partial<GridConfig>, source?: 'api' | 'view' | 'import' | 'storage') => void;
  /** Returns to `defaultConfig` (keeps the sidebar open or closed). */
  reset: () => void;
  /** False until the stored config has been read (async adapters). */
  readonly hydrated: boolean;
}

/** @internal The config API plus its own layout timeline, which the grid merges with edits into `history`. */
export interface GridConfigInternal extends GridConfigApi {
  undo: () => void;
  redo: () => void;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  /** @internal Timeline position of the next undo step, if any. */
  peekUndoSeq: () => number | undefined;
  /** @internal Timeline position of the next redo step, if any. */
  peekRedoSeq: () => number | undefined;
  /** @internal Drops the redo steps (a newer edit happened). */
  clearRedo: () => void;
}

const CONFIG_KEY = 'config';
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function useGridConfig(options: MaybeGetter<UseGridConfigOptions>): GridConfigInternal {
  // One derived per option: the getter rebuilds the options object, and each consumer below must re-run only when
  // its own input changes (React's deps arrays).
  const controlled = $derived(read(options).config);
  const storage = $derived(read(options).storage);
  const key = $derived.by(() => {
    const storageKey = read(options).storageKey;
    return storageKey ? `${storageKey}:${CONFIG_KEY}` : CONFIG_KEY;
  });
  const historyLimit = $derived(read(options).historyLimit ?? 50);
  const persistWait = $derived(read(options).persistWait ?? 300);
  // React keeps the defaults in a ref and re-derives only when the column structure itself changes.
  const defaultsNow = () => untrack(() => read(options).defaults);
  const treeSignature = $derived(stableStringify(read(options).defaults.tree));
  const defaultConfig = $derived.by(() => {
    void treeSignature;
    return untrack(() => createDefaultConfig(read(options).defaults, read(options).initialConfig));
  });

  // React's `useState(defaultConfig)`: the first default config, taken when first needed (reading options while the
  // function runs would be an eager read).
  let initialConfig: GridConfig | undefined;
  let internal = $state.raw<GridConfig | undefined>(undefined);
  let hydratedState = $state.raw<boolean | undefined>(undefined);
  // React's `useState(!storage)`: whether there was storage when first asked, kept from then on (storage added later
  // loads without reporting "not hydrated" in between). A plain variable: it is read in deriveds, never written there.
  let initiallyHydrated: boolean | undefined;
  const current = $derived.by(() => {
    void treeSignature;
    const base = controlled ?? internal ?? (initialConfig ??= defaultConfig);
    return sanitizeConfig(base, defaultsNow());
  });

  // React's `currentRef`: the config the next change builds on. A commit the parent hasn't applied yet (controlled)
  // stays the base until the config itself changes.
  let latest: { base: GridConfig; value: GridConfig } | undefined;
  const currentRef = () => {
    const c = current;
    return latest && latest.base === c ? latest.value : c;
  };

  let past: GridConfig[] = [];
  let future: GridConfig[] = [];
  // Timeline positions, parallel to past/future.
  let pastSeq: number[] = [];
  let futureSeq: number[] = [];
  let localSeq = 0;
  const seq = () => read(options).nextSeq?.() ?? ++localSeq;
  let lastCoalesce: { key: string; at: number } | null = null;
  let version = $state(0);
  const historyChanged = () => version++;

  const persist = createDebouncer(
    (next: GridConfig) => {
      const adapter = storage;
      if (!adapter) return;
      void adapter.set(key, JSON.stringify(next));
    },
    () => ({
      wait: persistWait,
      // A change made just before the grid goes away is saved then, not dropped with the timer.
      onUnmount: (debouncer) => debouncer.flush(),
    }),
  );

  const commit = (next: GridConfig, change: ConfigChangeMeta) => {
    const base = current;
    if (controlled === undefined) internal = next;
    latest = { base: controlled === undefined ? current : base, value: next };
    persist.maybeExecute(next);
    read(options).onConfigChange?.(next, change);
  };

  const pushHistory = (prev: GridConfig, updateOptions?: UpdateOptions) => {
    if (updateOptions?.history === false) return;
    const now = Date.now();
    const last = lastCoalesce;
    if (updateOptions?.coalesceKey && last && last.key === updateOptions.coalesceKey && now - last.at < 1000) {
      lastCoalesce = { key: updateOptions.coalesceKey, at: now };
      return;
    }
    lastCoalesce = updateOptions?.coalesceKey ? { key: updateOptions.coalesceKey, at: now } : null;
    past = [...past, prev].slice(-historyLimit);
    pastSeq = [...pastSeq, seq()].slice(-historyLimit);
    future = [];
    futureSeq = [];
    read(options).onPush?.();
    historyChanged();
  };

  const update: GridConfigApi['update'] = handler((updater, change, updateOptions) => {
    const prev = currentRef();
    const next = updater(prev);
    if (next === prev) return;
    pushHistory(prev, updateOptions);
    commit(next, change);
  });

  const setConfig: GridConfigApi['setConfig'] = handler((partial, source = 'api') => {
    const prev = currentRef();
    // Any config may be in an older grid format (a view, an import, or one an app saved and passes back through
    // ref.setConfig): upgrade it before merging, or it would take the current schemaVersion and skip its migrations.
    // Migrations are no-ops on configs already in the current format.
    const input = upgradeSchema(partial as Record<string, unknown>);
    const next = sanitizeConfig({ ...prev, ...input }, defaultsNow());
    if (source !== 'storage') pushHistory(prev);
    commit(next, { type: 'set', source });
  });

  const reset = handler(() => {
    const prev = currentRef();
    pushHistory(prev);
    commit({ ...defaultConfig, sidebarOpen: prev.sidebarOpen }, { type: 'reset' });
  });

  const undo = handler(() => {
    const prev = past.at(-1);
    if (!prev) return;
    past = past.slice(0, -1);
    pastSeq = pastSeq.slice(0, -1);
    future = [currentRef(), ...future];
    futureSeq = [seq(), ...futureSeq];
    lastCoalesce = null;
    historyChanged();
    commit(prev, { type: 'set', source: 'undo' });
  });

  const redo = handler(() => {
    const next = future[0];
    if (!next) return;
    future = future.slice(1);
    futureSeq = futureSeq.slice(1);
    past = [...past, currentRef()].slice(-historyLimit);
    pastSeq = [...pastSeq, seq()].slice(-historyLimit);
    lastCoalesce = null;
    historyChanged();
    commit(next, { type: 'set', source: 'redo' });
  });

  // Load the stored config once per adapter and key (sync or async). Effects never run on the server.
  $effect(() => {
    const adapter = storage;
    const storeKey = key;
    if (!adapter) return;
    let cancelled = false;
    const apply = (json: string | null) => {
      if (cancelled) return;
      if (json) {
        const defaults = defaultsNow();
        // The grid's format first, so the app's `migrate` only ever sees the current format.
        const parsed = parseConfig(json);
        const raw = migrateConfig(isRecord(parsed) ? upgradeSchema(parsed) : parsed, defaults.version, read(options).migrate);
        if (raw) {
          const next = sanitizeConfig(raw, defaults);
          const base = current;
          if (controlled === undefined) internal = next;
          latest = { base: controlled === undefined ? current : base, value: next };
          read(options).onConfigChange?.(next, { type: 'set', source: 'storage' });
        }
      }
      hydratedState = true;
    };
    // Only the adapter and key re-run the load; what `apply` reads and writes must not subscribe the effect.
    untrack(() => {
      const result = adapter.get(storeKey);
      if (result instanceof Promise) result.then(apply, () => apply(null));
      else apply(result);
    });
    return () => {
      cancelled = true;
    };
  });

  return {
    get config() {
      return current;
    },
    get defaultConfig() {
      return defaultConfig;
    },
    update,
    setConfig,
    reset,
    undo,
    redo,
    get canUndo() {
      void version;
      return past.length > 0;
    },
    get canRedo() {
      void version;
      return future.length > 0;
    },
    get hydrated() {
      return hydratedState ?? (initiallyHydrated ??= !storage);
    },
    peekUndoSeq: () => pastSeq.at(-1),
    peekRedoSeq: () => futureSeq[0],
    // Called when an edit lands on the shared timeline. It also ends a coalescing run: a resize after the edit merged
    // into one before it would keep the older position, and undo would skip past the edit.
    clearRedo: () => {
      future = [];
      futureSeq = [];
      lastCoalesce = null;
    },
  };
}
