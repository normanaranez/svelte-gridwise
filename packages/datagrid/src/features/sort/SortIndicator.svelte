<!-- React's `SortIndicator.tsx`: the direction arrow, plus the column's 1-based priority while several are sorted. -->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';

  let { direction, index, multi }: { direction: false | 'asc' | 'desc'; index: number; multi: boolean } = $props();
</script>

{#if direction}
  <span class="inline-flex items-center gap-0.5 text-dg-accent" aria-hidden="true">
    <Icon name={direction === 'asc' ? 'arrow-up' : 'arrow-down'} />
    {#if multi}
      <span class="min-w-3.5 rounded-full bg-dg-accent px-1 text-center text-[10px] leading-3.5 text-dg-accent-text">
        {index + 1}
      </span>
    {/if}
  </span>
{/if}
