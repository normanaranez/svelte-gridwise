<!--
  React's `ColumnsSidebar.tsx`. AG Grid-style sidebar: a vertical strip with a button per tool panel (Columns, Filters,
  Views), always shown, and the open panel beside it. A button opens its panel; the open panel's button closes it.
  Which panel is open is session state; the config only stores whether the sidebar is open.
-->
<script lang="ts">
  import { createDebouncer } from '@tanstack/svelte-pacer';
  import type { SidebarOptions, SidebarTab } from '../../types';
  import { useGridUi } from '../GridContext';
  import SidebarTree from './SidebarTree.svelte';
  import FiltersPanel from './FiltersPanel.svelte';
  import ViewsPanel from './ViewsPanel.svelte';
  import { inputClass } from '../../features/filter/filters/shared.svelte';
  import Icon from '../Icon.svelte';
  import RowGroupsSection from './RowGroupsSection.svelte';

  let {
    options,
    tabs,
    open,
    tab,
    onTabChange,
    returnFocus,
  }: {
    options: SidebarOptions;
    tabs: SidebarTab[];
    open: boolean;
    /** The panel to show (the grid keeps it, so `ref.openSidebar(tab)` can choose it). */
    tab: SidebarTab;
    onTabChange: (tab: SidebarTab) => void;
    /** Where focus goes when the panel closes and there is no button strip to return to. */
    returnFocus: () => HTMLElement | null;
  } = $props();

  const ui = useGridUi();
  const grid = $derived(ui.grid);
  const t = $derived(grid.locale);
  const uid = $props.id();
  const icons = { columns: 'columns', filters: 'filter', views: 'views' } as const satisfies Record<SidebarTab, string>;
  const buttons = $derived(options.buttons !== false);
  let searchInput = $state('');
  let search = $state('');
  const debounced = createDebouncer((v: string) => (search = v), { wait: 200 });
  const labels = $derived<Record<SidebarTab, string>>({ columns: t.columns, filters: t.filters, views: t.views });
  const start = $derived(options.position === 'left');
  const tabId = (id: SidebarTab) => `${uid}-tab-${id}`;
  const panelId = `${uid}-panel`;

  const choose = (id: SidebarTab) => {
    if (open && tab === id) {
      grid.actions.toggleSidebar(false);
      return;
    }
    onTabChange(id);
    if (!open) grid.actions.toggleSidebar(true);
  };
  const onTabKey = (e: KeyboardEvent & { currentTarget: HTMLButtonElement }) => {
    const i = tabs.indexOf(tab);
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : step ? (i + step + tabs.length) % tabs.length : -1;
    if (to < 0) return;
    e.preventDefault();
    const next = tabs[to] as SidebarTab;
    // Moving selects the panel to show; a closed sidebar stays closed until Enter, Space or a click.
    onTabChange(next);
    (e.currentTarget.parentElement?.querySelector(`#${CSS.escape(tabId(next))}`) as HTMLElement | null)?.focus();
  };
</script>

{#snippet strip()}
  {#if buttons}
    <div
      role="tablist"
      aria-label={t.columns}
      aria-orientation="vertical"
      data-dg-sidebar-strip=""
      class="flex w-9 shrink-0 flex-col gap-1 bg-dg-header py-2 {start ? 'border-e' : 'border-s'} border-dg-border"
    >
      {#each tabs as id (id)}
        {const active = $derived(open && tab === id)}
        <button
          type="button"
          role="tab"
          id={tabId(id)}
          aria-selected={active}
          aria-controls={active ? panelId : undefined}
          tabindex={tab === id ? 0 : -1}
          onclick={() => choose(id)}
          onkeydown={onTabKey}
          title={labels[id]}
          class="flex flex-col items-center gap-2 py-3 text-xs {start ? 'border-e-2' : 'border-s-2'} {active
            ? 'border-dg-accent bg-dg-bg font-semibold text-dg-accent'
            : 'border-transparent text-dg-header-text hover:bg-dg-bg hover:text-dg-text'}"
          ><Icon name={icons[id]} /><span class="[writing-mode:vertical-rl]">{labels[id]}</span></button
        >
      {/each}
    </div>
  {/if}
{/snippet}

<!-- A landmark only while a panel is open: many grids on one page would otherwise each add a "Columns" landmark. -->
<div
  role={open ? 'complementary' : undefined}
  aria-label={open ? t.columns : undefined}
  data-dg-sidebar=""
  class="relative flex shrink-0 bg-dg-bg {ui.classNames.sidebar ?? ''}"
>
  {#if start}{@render strip()}{/if}
  {#if open}
    <!-- Without the strip there is no tab to belong to: the panel is named by its title instead. -->
    <div
      role={buttons ? 'tabpanel' : undefined}
      id={panelId}
      aria-labelledby={buttons ? tabId(tab) : `${uid}-title`}
      class="relative z-10 flex w-80 min-w-0 flex-col border-dg-border bg-dg-bg shadow-dg-menu {start ? 'border-e' : 'border-s'}"
    >
      <div class="flex items-center justify-between gap-2 border-b border-dg-border bg-dg-header px-3 py-2">
        <span id="{uid}-title" data-dg-sidebar-title="" class="truncate text-sm font-semibold text-dg-header-text">{labels[tab]}</span>
        <button
          type="button"
          aria-label={t.close}
          title={t.close}
          onclick={() => {
            // The close button goes away with the panel; hand focus to the panel's button (or, without the strip, the
            // control that opened it) rather than <body>.
            (buttons ? document.getElementById(tabId(tab)) : returnFocus())?.focus();
            grid.actions.toggleSidebar(false);
          }}
          class="inline-flex size-7 shrink-0 items-center justify-center rounded-dg text-dg-header-text hover:bg-dg-bg hover:text-dg-text"
        >
          <Icon name="close" />
        </button>
      </div>
      <div class="min-h-0 flex-1 overflow-auto">
        {#if tab === 'columns'}
          <div class="flex flex-col gap-2 p-2">
            {#if ui.grid.groupingEnabled && ui.props.showGroupPanel}<RowGroupsSection />{/if}
            <div class="flex gap-1">
              <input
                type="search"
                class={inputClass}
                placeholder={t.searchColumns}
                aria-label={t.searchColumns}
                value={searchInput}
                oninput={(e) => {
                  searchInput = e.currentTarget.value;
                  debounced.maybeExecute(e.currentTarget.value);
                }}
              />
              <button type="button" class="shrink-0 rounded-dg px-2 text-xs text-dg-accent hover:bg-dg-hover" onclick={() => grid.actions.resetColumns()}>
                {t.resetColumns}
              </button>
            </div>
            <SidebarTree {search} />
          </div>
        {:else if tab === 'filters'}
          <FiltersPanel />
        {:else if tab === 'views'}
          <ViewsPanel />
        {/if}
      </div>
    </div>
  {/if}
  {#if !start}{@render strip()}{/if}
</div>
