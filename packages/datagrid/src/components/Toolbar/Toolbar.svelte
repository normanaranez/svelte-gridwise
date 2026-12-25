<!--
  React's `Toolbar.tsx`: search, views, undo/redo, density, export and shortcuts, with each button's shortcut in its
  title.
-->
<script lang="ts">
  import type { Density, ToolbarControls } from '../../types';
  import { useGridUi } from '../GridContext';
  import type { EditingInternal } from '../../features/editing/useCellEditing.svelte';
  import GlobalSearch from '../../features/filter/GlobalSearch.svelte';
  import Icon from '../Icon.svelte';
  import ExportMenu from '../../features/export/ExportMenu.svelte';
  import Popover from '../Menu/Popover.svelte';
  import ViewsPanel from '../Sidebar/ViewsPanel.svelte';

  let {
    controls: controlsProp,
    viewsEnabled,
  }: {
    controls?: ToolbarControls | undefined;
    /** Storage, built-in views or the sidebar's Views tab turn on the Views button. */
    viewsEnabled: boolean;
  } = $props();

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
  let toolbarEl = $state<HTMLDivElement | null>(null);
  let exportButton = $state<HTMLButtonElement | null>(null);
  let viewsButton = $state<HTMLButtonElement | null>(null);
  let viewsOpen = $state(false);
  const active = $derived(grid.views.activeView);
  const title = (label: string, action: string) => {
    const k = ui.formatHotkey(action);
    return k ? `${label} (${k})` : label;
  };
</script>

<div bind:this={toolbarEl} role="toolbar" aria-label={t.grid} class="flex flex-wrap items-center gap-1 border-b border-dg-border p-2 {ui.classNames.toolbar ?? ''}">
  {#if controls.search}<GlobalSearch />{/if}
  <div class="flex-1"></div>
  {#if viewsEnabled}
    <button bind:this={viewsButton} type="button" class={iconBtn} aria-haspopup="dialog" aria-expanded={viewsOpen} onclick={() => (viewsOpen = !viewsOpen)}
      ><Icon name="views" /><span class="max-w-40 truncate">{active?.name ?? t.views}</span>{#if active && grid.views.modified}<span
          class="size-2 rounded-full bg-dg-accent"
          aria-label={t.viewModified}
        ></span>{/if}</button
    >
  {/if}
  <!-- Outside the `{#if}` above: a portalled popover must be the only node of its own block (portal.ts). -->
  {#if viewsEnabled}
    <Popover open={viewsOpen} anchor={viewsButton} container={ui.portal} onClose={() => (viewsOpen = false)} label={t.views} placement="bottom-end">
      <div class="w-80">
        <ViewsPanel onApplied={() => (viewsOpen = false)} />
      </div>
    </Popover>
  {/if}
  {#if controls.undoRedo}
    <button type="button" class={iconBtn} aria-label={t.undo} title={title(t.undo, 'undo')} disabled={!editing.canUndo} onclick={() => editing.undo()}>
      <Icon name="undo" />
    </button>
    <button type="button" class={iconBtn} aria-label={t.redo} title={title(t.redo, 'redo')} disabled={!editing.canRedo} onclick={() => editing.redo()}>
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
  {#if controls.export}
    <button
      bind:this={exportButton}
      type="button"
      class={iconBtn}
      aria-haspopup="dialog"
      aria-expanded={ui.exportMenuOpen}
      title={title(t.export, 'export')}
      onclick={() => ui.setExportMenuOpen(!ui.exportMenuOpen)}><Icon name="download" /><span>{t.export}</span></button
    >
  {/if}
  <!-- The export shortcut opens the menu even when its button is hidden; it then hangs off the toolbar. -->
  <ExportMenu anchor={exportButton ?? toolbarEl} open={ui.exportMenuOpen} onClose={() => ui.setExportMenuOpen(false)} />
  {#if controls.shortcuts}
    <button type="button" class={iconBtn} aria-label={t.shortcuts} title={title(t.shortcuts, 'help')} onclick={() => ui.openShortcuts()}>
      <Icon name="keyboard" />
    </button>
  {/if}
</div>
