<!-- The average, count, minimum, maximum and sum of the selected cells (React's `SelectionSummary.tsx`). -->
<script lang="ts">
  import { selectionSummaryTexts, summarizeSelection, type SummaryColumn } from '@gridwise/core';
  import { isSystemColumn } from '../../core/columns';
  import { useGridUi } from '../../components/GridContext';

  const { grid } = useGridUi();
  const texts = $derived.by(() => {
    const { table, locale } = grid;
    if (table.getSelectedCellCount() <= 1) return [];
    const columns: (SummaryColumn | undefined)[] = [];
    for (const [id, index] of Object.entries(table.getCellSelectionColumnIndexes())) columns[index] = isSystemColumn(id) ? undefined : table.getColumn(id);
    return selectionSummaryTexts(summarizeSelection(table.getCellSelectionBounds(), table.getRowModel().rows, columns), locale);
  });
</script>

<!-- Not live: it changes with every cell a range grows by. -->
{#if texts.length}
  <span class="dg-selection-summary flex flex-wrap justify-end gap-x-4 px-2" style:margin-inline-start="auto" aria-live="off">
    {#each texts as text (text)}<span>{text}</span>{/each}
  </span>
{/if}
