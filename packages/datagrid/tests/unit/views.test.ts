import { act, renderHook, waitFor } from '../renderHook.svelte';
import { memoryStorageAdapter } from '@gridwise/core';
import { isViewModified, useViews } from '../../src/features/persistence/views.svelte';
import { createDefaultConfig } from '../../src/features/persistence/config';
import type { GridConfig, GridConfigInput, GridView, ViewsState } from '../../src';
import { makeDefaults } from '../fixtures';

const base: GridConfig = createDefaultConfig(makeDefaults());
const compact: GridConfig = { ...base, density: 'compact' };
const builtIn: GridView = { id: 'builtin', name: 'Built-in', config: base, readOnly: true };
const mine: GridView = { id: 'mine', name: 'Mine', config: base };
const state = (over: Partial<ViewsState> = {}): ViewsState => ({
  views: [builtIn, mine],
  activeViewId: null,
  defaultViewId: null,
  ...over,
});

describe('isViewModified', () => {
  it('is false with no active view', () => {
    expect(isViewModified(state(), compact)).toBe(false);
  });

  it('compares the active view config with the current config', () => {
    expect(isViewModified(state({ activeViewId: 'mine' }), base)).toBe(false);
    expect(isViewModified(state({ activeViewId: 'mine' }), compact)).toBe(true);
  });

  it('ignores the sidebar state', () => {
    expect(isViewModified(state({ activeViewId: 'mine' }), { ...base, sidebarOpen: !base.sidebarOpen })).toBe(false);
  });

  it('a view that leaves out a field is not modified by that field', () => {
    const { density: _d, globalFilter: _g, ...partial } = base;
    const lean: GridView = { id: 'lean', name: 'Lean', config: partial };
    const s = { ...state({ activeViewId: 'lean' }), views: [lean] };
    expect(isViewModified(s, compact)).toBe(false);
    expect(isViewModified(s, { ...compact, columnOrder: [...compact.columnOrder].reverse() })).toBe(true);
  });

  it('a view saved before a column was added is not modified once applied', () => {
    const older = { ...base, columnOrder: base.columnOrder.slice(0, -1) };
    const s = { ...state({ activeViewId: 'old' }), views: [{ id: 'old', name: 'Old', config: older }] };
    // Applying fills the new column back in, as sanitizeConfig does.
    const normalize = (c: GridConfig) => ({ ...c, columnOrder: base.columnOrder });
    expect(isViewModified(s, base, normalize)).toBe(false);
    expect(isViewModified(s, compact, normalize)).toBe(true);
  });

  it('is false when the active id no longer exists', () => {
    expect(isViewModified(state({ activeViewId: 'ghost' }), compact)).toBe(false);
  });
});

describe('useViews', () => {
  const setup = (storage = memoryStorageAdapter(), config: GridConfig = base) => {
    const applyConfig = vi.fn<(c: GridConfigInput) => void>();
    const hook = renderHook(
      (props: { config: GridConfig }) =>
        useViews(() => ({ builtIn: [{ id: 'b', name: 'B', config: compact }], storage, storageKey: 'grid', config: props.config, applyConfig, copySuffix: 'copy' })),
      { initialProps: { config } },
    );
    return { ...hook, storage, applyConfig };
  };

  it('lists built-in views as read-only and persists only user views', async () => {
    const { result, storage } = setup();
    expect(result.current.state.views).toEqual([{ id: 'b', name: 'B', config: compact, readOnly: true }]);
    act(() => result.current.saveAsNew('Mine'));
    await waitFor(() => expect(storage.data.get('grid:views')).toBeDefined());
    const stored = JSON.parse(storage.data.get('grid:views') ?? '{}') as ViewsState;
    expect(stored.views.map((v) => v.name)).toEqual(['Mine']);
    expect(stored.activeViewId).toBe(result.current.state.activeViewId);
  });

  // Svelte-only (D52): React's `loaded` starts as `!storage`, so storage given after mount takes writes before its
  // load. The port waits for the stored list, so a view saved meanwhile never writes over it.
  it('storage added after mount: nothing is written before its stored views load', async () => {
    let resolve: (v: string | null) => void = () => undefined;
    const set = vi.fn();
    const storage = { get: () => new Promise<string | null>((r) => (resolve = r)), set, remove: vi.fn() };
    const applyConfig = vi.fn<(c: GridConfigInput) => void>();
    const { result, rerender } = renderHook(
      (props: { storage?: typeof storage }) =>
        useViews(() => ({ ...(props.storage ? { storage: props.storage } : {}), storageKey: 'grid', config: base, applyConfig, copySuffix: 'copy' })),
      { initialProps: {} as { storage?: typeof storage } },
    );
    rerender({ storage });
    act(() => result.current.saveAsNew('Early'));
    expect(set).not.toHaveBeenCalled();
    await act(async () => resolve(JSON.stringify({ views: [{ id: 'u', name: 'Stored', config: base }], activeViewId: null, defaultViewId: null })));
    await waitFor(() => expect(result.current.state.views.map((v) => v.name)).toContain('Stored'));
    act(() => result.current.saveAsNew('Later'));
    await waitFor(() => expect(set).toHaveBeenCalled());
    const written = JSON.parse(set.mock.calls.at(-1)![1] as string) as ViewsState;
    expect(written.views.map((v) => v.name)).toContain('Stored');
  });

  it('applies a view and reports modifications against the current config', () => {
    const { result, applyConfig, rerender } = setup();
    act(() => result.current.apply('b'));
    expect(applyConfig).toHaveBeenCalledWith(compact);
    expect(result.current.activeView?.id).toBe('b');
    expect(result.current.modified).toBe(true);
    rerender({ config: compact });
    expect(result.current.modified).toBe(false);
  });

  it('loads stored user views', async () => {
    const storage = memoryStorageAdapter({
      'grid:views': JSON.stringify({ views: [{ id: 'u', name: 'Stored', config: base }, { bad: true }], activeViewId: 'u', defaultViewId: 'u' }),
    });
    const { result } = setup(storage);
    await waitFor(() => expect(result.current.state.views.map((v) => v.id)).toEqual(['b', 'u']));
    expect(result.current.state.defaultViewId).toBe('u');
  });

  it('cannot remove a built-in view through the hook', () => {
    const { result } = setup();
    act(() => result.current.remove('b'));
    expect(result.current.state.views.map((v) => v.id)).toEqual(['b']);
  });
});
