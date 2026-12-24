<!-- The overview's live demo (React's FeatureTour): one tab per grid, so every feature is a click away. Only the open tab is mounted. -->
<script lang="ts" module>
  const TABS = [
    {
      id: 'everything',
      label: 'Everything',
      example: 'KitchenSink',
      title: 'Everything on',
      features: [
        'Row grouping',
        'Group panel',
        'Grouped columns',
        'Group and footer totals',
        'Pinned rows',
        'Cell editing',
        'Fill handle',
        'Cell ranges',
        'Row selection',
        'Set and floating filters',
        'Cell menu',
        'Column pinning',
        'Toolbar',
        'Sidebar',
        'Saved views',
      ],
    },
    {
      id: 'custom',
      label: 'Custom',
      example: 'TourCustom',
      title: 'Custom controls',
      features: ['Your own toolbar', 'No built-in toolbar', 'Sidebar without buttons', 'Methods through bind:this', 'Undo and redo', 'Export'],
    },
    { id: 'tree', label: 'Tree data', example: 'TourTree', title: 'Tree data', features: ['Tree data', 'Row drag', 'Folder totals', 'Row selection'] },
    { id: 'detail', label: 'Master-detail', example: 'MasterDetail', title: 'Master-detail', features: ['Detail panels', 'Nested grids', 'Keyboard into panels'] },
    {
      id: 'server',
      label: 'Server data',
      example: 'KitchenSinkServer',
      title: 'Server data',
      features: ['Infinite scroll', 'Server sorting and filtering', 'Server set-filter options', 'Export all rows'],
    },
  ] as const;

  type TabId = (typeof TABS)[number]['id'];
</script>

<script lang="ts">
  import Example from '#lib/Example.svelte';

  const uid = $props.id();
  let active = $state<TabId>('everything');
  const tabs: HTMLButtonElement[] = [];
  const current = $derived(TABS.find((t) => t.id === active)!);

  function onkeydown(e: KeyboardEvent, i: number) {
    const last = TABS.length - 1;
    const to =
      e.key === 'ArrowRight' ? (i + 1) % TABS.length : e.key === 'ArrowLeft' ? (i + last) % TABS.length : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1;
    if (to < 0) return;
    e.preventDefault();
    active = TABS[to]!.id;
    tabs[to]?.focus();
  }
</script>

<div data-feature-tour class="mt-10">
  <div role="tablist" aria-label="Feature tour" class="flex flex-wrap gap-1 rounded-[var(--radius-control)] border border-line bg-surface p-1 sm:inline-flex">
    {#each TABS as t, i (t.id)}
      <button
        bind:this={tabs[i]}
        role="tab"
        type="button"
        id="{uid}-tab-{t.id}"
        aria-selected={active === t.id}
        aria-controls="{uid}-panel"
        tabindex={active === t.id ? 0 : -1}
        onclick={() => (active = t.id)}
        onkeydown={(e) => onkeydown(e, i)}
        class="rounded-md px-4 py-1.5 text-sm font-medium transition-colors {active === t.id ? 'bg-gw-blue-600 text-white' : 'text-fg-muted hover:text-heading'}"
        >{t.label}</button
      >
    {/each}
  </div>
  <div role="tabpanel" id="{uid}-panel" aria-labelledby="{uid}-tab-{active}">
    <ul aria-label="Features in this grid" class="mt-4 flex flex-wrap gap-1.5">
      {#each current.features as f (f)}
        <li class="rounded-full border border-line px-2.5 py-0.5 text-xs text-fg-muted">{f}</li>
      {/each}
    </ul>
    <!-- Keyed, so switching tabs mounts a fresh grid instead of reusing the last one's state. -->
    {#key current.id}
      <Example name={current.example} title={current.title} />
    {/key}
  </div>
</div>
