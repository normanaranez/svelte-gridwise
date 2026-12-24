<!--
  React's `Toolbar.tsx`: search, views, undo/redo, density, export and shortcuts. Search, undo/redo and density are
  here; the views button and popover arrive with views (Phase 4 group 7), export with group 6, the shortcuts button
  and the shortcut hints in button titles with hotkeys (group 16). FEATURE_PARITY §7 tracks them.
-->
<script lang="ts">
  import type { Density, ToolbarControls } from '../../types';
  import { useGridUi } from '../GridContext';
  import type { EditingInternal } from '../../features/editing/useCellEditing.svelte';
  import GlobalSearch from '../../features/filter/GlobalSearch.svelte';
  import Icon from '../Icon.svelte';

  let { controls: controlsProp }: { controls?: ToolbarControls | undefined } = $props();

  const iconBtn =
    'inline-flex h-8 items-center gap-1.5 rounded-dg px-2 text-dg-text hover:bg-dg-hover disabled:opacity-40 aria-pressed:bg-dg-hover aria-expanded:bg-dg-hover';
  const DEFAULT_CONTROLS: Required<Omit<ToolbarControls, 'sidebarToggle'>> = {
    search: true,
    undoRedo: false,
    density: false,
    export: false,
    shortcuts: false,
  };

  const ui = useGridUi();
  const grid = ui.grid;
  const controls = $derived({ ...DEFAULT_CONTROLS, ...controlsProp });
  // Undo and redo cover edits and layout changes on one timeline.
  const editing = grid.editing as EditingInternal<Record<string, unknown>>;
  const t = $derived(grid.locale);
</script>

<div role="toolbar" aria-label={t.grid} class="flex flex-wrap items-center gap-1 border-b border-dg-border p-2 {ui.classNames.toolbar ?? ''}">
  {#if controls.search}<GlobalSearch />{/if}
  <div class="flex-1"></div>
  {#if controls.undoRedo}
    <button type="button" class={iconBtn} aria-label={t.undo} title={t.undo} disabled={!editing.canUndo} onclick={() => editing.undo()}>
      <Icon name="undo" />
    </button>
    <button type="button" class={iconBtn} aria-label={t.redo} title={t.redo} disabled={!editing.canRedo} onclick={() => editing.redo()}>
      <Icon name="redo" />
    </button>
  {/if}
  {#if controls.density}
    <select
      aria-label={t.density}
      class="h-8 rounded-dg border border-dg-input-border bg-dg-input px-2"
      value={grid.config.density ?? 'standard'}
      onchange={(e) => grid.actions.setDensity(e.currentTarget.value as Density)}
    >
      <option value="compact">{t.densityCompact}</option>
      <option value="standard">{t.densityStandard}</option>
      <option value="comfortable">{t.densityComfortable}</option>
    </select>
  {/if}
</div>
