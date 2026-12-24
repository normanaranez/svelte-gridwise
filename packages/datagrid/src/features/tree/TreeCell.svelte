<!-- The tree column's cell (React's `TreeCell` in `treeColumns.tsx`): indentation, expand button and the row's label. -->
<script lang="ts" generics="TData extends RowData">
  import type { RowData } from '@tanstack/svelte-table';
  import type { GridRow, TreeDataCommonOptions } from '../../types';
  import type { GridLocale } from '../i18n/locales/en';
  import type { TreeRef } from './treeColumns';
  import Icon from '../../components/Icon.svelte';

  let {
    row,
    label,
    getOptions,
    tree,
    getLocale,
  }: {
    row: GridRow<TData>;
    label: string;
    getOptions: () => TreeDataCommonOptions<TData>['column'];
    tree: TreeRef<TData>;
    getLocale: () => GridLocale;
  } = $props();

  const options = $derived(getOptions());
  const canExpand = $derived(row.getCanExpand());
  const expanded = $derived(row.getIsExpanded());
  const childCount = $derived(tree.current?.children.get(row.original)?.length ?? 0);
</script>

<!-- Children sit flush against their tags: the cell's `textContent` is the label alone, as in React (copy and tests read it). -->
<span class="flex min-w-0 items-center gap-1" style:padding-inline-start="{row.depth * 18}px"
  >{#if canExpand}<button
      type="button"
      tabindex={-1}
      aria-label={expanded ? getLocale().collapseRow : getLocale().expandRow}
      aria-expanded={expanded}
      onmousedown={(e) => e.stopPropagation()}
      onclick={(e) => {
        e.stopPropagation();
        row.toggleExpanded();
      }}
      class="shrink-0 rounded p-0.5 text-dg-muted hover:bg-dg-hover rtl:[&>svg]:-scale-x-100"
      ><Icon name={expanded ? 'chevron-down' : 'chevron-right'} /></button
    >{:else}<span aria-hidden="true" class="inline-block w-5 shrink-0"></span>{/if}<span class="min-w-0 truncate"
    >{#if options?.renderLabel}{@render options.renderLabel(row, label)}{:else}{label}{/if}</span
  >{#if options?.showChildCount && childCount > 0}<span class="shrink-0 text-dg-muted">({childCount})</span>{/if}</span
>
