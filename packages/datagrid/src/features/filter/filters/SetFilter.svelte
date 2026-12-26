<script lang="ts">
  import { useGridUi } from '../../../components/GridContext';
  import { toSearchText, type SetFilterValue } from '@gridwise/core';
  import { inputClass, type FilterEditorProps } from './shared.svelte';

  let {
    value,
    onChange,
    label,
    options,
  }: FilterEditorProps<SetFilterValue> & {
    /** Distinct values: an array (client data) or a loader (server data). */
    options: string[] | ((signal: AbortSignal) => Promise<string[]> | string[]);
  } = $props();

  const ui = useGridUi();
  const t = $derived(ui.grid.locale);
  // A loader's result, and the loader it came from: while they differ, the list is loading.
  let loaded = $state.raw<string[]>([]);
  let loadedFor = $state.raw<unknown>(null);
  let search = $state('');

  $effect(() => {
    const load = options;
    if (Array.isArray(load)) return;
    let cancelled = false;
    const controller = new AbortController();
    Promise.resolve(load(controller.signal)).then(
      (v) => {
        if (cancelled) return;
        loaded = v;
        loadedFor = load;
      },
      () => {
        if (!cancelled) loadedFor = load;
      },
    );
    return () => {
      cancelled = true;
      controller.abort();
    };
  });

  const all = $derived(Array.isArray(options) ? options : loaded);
  const loading = $derived(!Array.isArray(options) && loadedFor !== options);
  const shown = $derived.by(() => {
    const q = toSearchText(search.trim());
    return q ? all.filter((v) => toSearchText(v).includes(q)) : all;
  });
  // No filter value means everything is selected.
  const selected = $derived(new Set(value?.values ?? all));
  const allShownSelected = $derived(shown.length > 0 && shown.every((v) => selected.has(v)));
  const commit = (next: Set<string>) =>
    onChange(next.size === all.length ? undefined : { kind: 'set', values: all.filter((v) => next.has(v)) });
  const toggleShown = () => {
    const next = new Set(selected);
    for (const v of shown) {
      if (allShownSelected) next.delete(v);
      else next.add(v);
    }
    commit(next);
  };
  const toggle = (v: string) => {
    const next = new Set(selected);
    if (next.has(v)) next.delete(v);
    else next.add(v);
    commit(next);
  };
</script>

<div class="flex flex-col gap-2">
  <input
    class={inputClass}
    placeholder={t.filterSearchValues}
    aria-label="{label} {t.filterSearchValues}"
    value={search}
    oninput={(e) => (search = e.currentTarget.value)}
  />
  <div class="max-h-56 overflow-auto" role="group" aria-label={label} aria-busy={loading}>
    {#if loading}
      <div class="p-2 text-dg-muted">{t.loading}</div>
    {:else}
      <label class="flex items-center gap-2 rounded-dg px-1 py-1 hover:bg-dg-hover">
        <input
          type="checkbox"
          checked={allShownSelected}
          onchange={(e) => {
            const node = e.currentTarget;
            toggleShown();
            // A click that changes nothing (no values shown) leaves `allShownSelected` as it was, so Svelte wouldn't
            // undo the browser's toggle; React's controlled checkbox would. Read live, it shows what the change left.
            node.checked = allShownSelected;
          }}
        />
        <span>{t.filterSelectAll}</span>
      </label>
      {#each shown as v (v)}
        <label class="flex items-center gap-2 rounded-dg px-1 py-1 hover:bg-dg-hover">
          <input type="checkbox" checked={selected.has(v)} onchange={() => toggle(v)} />
          <span class="truncate">{v === '' ? `(${t.filterBlank})` : v}</span>
        </label>
      {/each}
    {/if}
  </div>
</div>
