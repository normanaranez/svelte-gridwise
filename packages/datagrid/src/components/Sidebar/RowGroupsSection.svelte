<!-- Grouped columns in order, with keyboard-friendly reorder and remove buttons (React's `RowGroupsSection.tsx`). -->
<script lang="ts">
  import { useGridUi } from '../GridContext';
  import Icon from '../Icon.svelte';

  const iconButton = 'rounded p-0.5 text-dg-muted hover:bg-dg-hover hover:text-dg-text disabled:opacity-30 disabled:hover:bg-transparent';

  const ui = useGridUi();
  const grid = ui.grid;
  const t = $derived(grid.locale);
  const grouping = $derived(grid.config.grouping ?? []);
  const move = (i: number, delta: -1 | 1) => {
    const next = [...grouping];
    const j = i + delta;
    [next[i], next[j]] = [next[j]!, next[i]!];
    grid.actions.setGrouping(next);
  };
</script>

<!-- A named section is a region already (React spells the role out; Svelte flags it as redundant). -->
<section aria-label={t.rowGroups} class="rounded-dg border border-dg-border p-2 text-xs">
  <h3 class="mb-1.5 font-semibold">{t.rowGroups}</h3>
  {#if grouping.length === 0}
    <p class="text-dg-muted">{t.rowGroupsEmpty}</p>
  {:else}
    <ol class="flex flex-col gap-1">
      {#each grouping as id, i (id)}
        {const label = $derived(grid.getLabel(id))}
        <li class="flex items-center gap-1 rounded-dg border border-dg-border bg-dg-header px-2 py-1">
          <span class="text-dg-muted tabular-nums">{i + 1}.</span>
          <span class="flex-1 truncate">{label}</span>
          <button type="button" aria-label={t.moveGroupUp} class={iconButton} disabled={i === 0} onclick={() => move(i, -1)}
            ><Icon name="arrow-up" width={12} height={12} /></button
          >
          <button type="button" aria-label={t.moveGroupDown} class={iconButton} disabled={i === grouping.length - 1} onclick={() => move(i, 1)}
            ><Icon name="arrow-down" width={12} height={12} /></button
          >
          <button
            type="button"
            aria-label="{t.ungroup} {label}"
            class="{iconButton} hover:text-dg-danger"
            onclick={() => grid.actions.setGrouping(grouping.filter((g) => g !== id))}><Icon name="close" width={12} height={12} /></button
          >
        </li>
      {/each}
    </ol>
  {/if}
</section>
