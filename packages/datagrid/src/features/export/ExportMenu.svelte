<!-- React's `ExportMenu.tsx`: format and row scope, with a progress bar and cancel for server-wide exports. -->
<script lang="ts">
  import type { ExportFormat, ExportScope } from '../../types';
  import { useGridUi } from '../../components/GridContext';
  import Popover from '../../components/Menu/Popover.svelte';

  let { anchor, open, onClose }: { anchor: HTMLElement | null; open: boolean; onClose: () => void } = $props();

  const ui = useGridUi();
  const grid = ui.grid;
  const t = $derived(grid.locale);
  let pickedFormat = $state<ExportFormat>();
  const format = $derived(pickedFormat ?? ui.props.exportDefaults?.format ?? 'csv');
  const hasSelection = $derived(grid.selection.state.mode === 'all' || grid.selection.state.selectedIds.length > 0);
  const canAll = $derived(!grid.data.isServer || !!grid.options.fetchAllForExport);
  const scopes = $derived(
    (
      [
        ['selected', t.exportScopeSelected, hasSelection],
        ['loaded', t.exportScopeLoaded, grid.data.isServer],
        ['all', t.exportScopeAll, canAll],
      ] as const
    ).filter(([, , show]) => show),
  );
  let pickedScope = $state<ExportScope>();
  // What the user picked, else `exportDefaults`, else the usual rows, as long as the menu offers it.
  const scope = $derived<ExportScope>(
    [pickedScope, ui.props.exportDefaults?.scope].find((s) => scopes.some(([id]) => id === s)) ?? (grid.data.isServer ? 'loaded' : 'all'),
  );
  const progress = $derived(ui.exportProgress);
</script>

<Popover {open} {anchor} container={ui.portal} {onClose} label={t.export} placement="bottom-end">
  <div class="flex w-64 flex-col gap-3 p-2">
    <fieldset class="flex flex-col gap-1">
      <legend class="mb-1 text-xs text-dg-muted">{t.export}</legend>
      {#each ['csv', 'xlsx'] as const as f (f)}
        <label class="flex items-center gap-2">
          <input type="radio" name="dg-export-format" checked={format === f} onchange={() => (pickedFormat = f)} />
          {f === 'csv' ? t.exportCsv : t.exportExcel}
        </label>
      {/each}
    </fieldset>
    <fieldset class="flex flex-col gap-1">
      <legend class="mb-1 text-xs text-dg-muted">{t.exportScope}</legend>
      {#each scopes as [s, label] (s)}
        <label class="flex items-center gap-2">
          <input type="radio" name="dg-export-scope" checked={scope === s} onchange={() => (pickedScope = s)} />
          {label}
        </label>
      {/each}
    </fieldset>
    {#if progress}
      <div class="flex flex-col gap-1" role="status" aria-live="polite">
        <span class="text-xs">{t.exportProgress(progress.loaded, progress.total)}</span>
        <progress class="w-full accent-[var(--dg-accent)]" max={progress.total ?? undefined} value={progress.total ? progress.loaded : undefined}></progress>
        <button type="button" class="self-end rounded-dg px-2 py-1 text-xs hover:bg-dg-hover" onclick={() => ui.cancelExport()}>
          {t.cancel}
        </button>
      </div>
    {:else}
      <button
        type="button"
        class="rounded-dg bg-dg-accent px-3 py-1.5 text-dg-accent-text"
        onclick={() => {
          void ui.exportData({ format, scope }).then(onClose, onClose);
        }}
      >
        {t.export}
      </button>
    {/if}
  </div>
</Popover>
