<script lang="ts">
  import { useGridUi } from '../../../components/GridContext';
  import { dateFilterOps, dateFilterTexts, dateOpNeedsValue, datePresets, type DateFilterOp, type DateFilterValue } from '@gridwise/core';
  import Field, { inputClass, type FilterEditorProps } from './shared.svelte';

  /** `presets={false}` leaves out the preset buttons; the menu still has them. */
  let { value, onChange, label, presets = true }: FilterEditorProps<DateFilterValue> & { presets?: boolean } = $props();

  const ui = useGridUi();
  const t = $derived(ui.grid.locale);
  const op = $derived<DateFilterOp>(value?.op ?? 'on');
  const texts = $derived(dateFilterTexts(t));
  const offered = $derived(datePresets(ui.props.dateFilterPresets));
  const set = (patch: Partial<DateFilterValue>) => onChange({ kind: 'date', op, ...value, ...patch });
</script>

<div class="flex flex-col gap-2">
  {#if presets && offered.length}
    <div class="flex flex-wrap gap-1" role="group" aria-label={label}>
      {#each offered as p (p)}
        <button
          type="button"
          aria-pressed={op === p}
          onclick={() => onChange({ kind: 'date', op: p })}
          class="rounded-dg border px-2 py-0.5 text-xs {op === p ? 'border-dg-accent bg-dg-accent text-dg-accent-text' : 'border-dg-input-border'}"
        >
          {texts[p]}
        </button>
      {/each}
    </div>
  {/if}
  <Field label={t.filterOperator}>
    <select class={inputClass} value={op} aria-label="{label} {t.filterOperator}" onchange={(e) => set({ op: e.currentTarget.value as DateFilterOp })}>
      {#each dateFilterOps(offered, op) as o (o)}<option value={o}>{texts[o]}</option>{/each}
    </select>
  </Field>
  {#if dateOpNeedsValue(op)}
    <Field label={t.filterValue}>
      <input
        type="date"
        class={inputClass}
        value={value?.value ?? ''}
        aria-label="{label} {t.filterValue}"
        oninput={(e) => set({ value: e.currentTarget.value || undefined })}
      />
    </Field>
  {/if}
  {#if op === 'between'}
    <Field label={t.filterValueTo}>
      <input
        type="date"
        class={inputClass}
        value={value?.valueTo ?? ''}
        aria-label="{label} {t.filterValueTo}"
        oninput={(e) => set({ valueTo: e.currentTarget.value || undefined })}
      />
    </Field>
  {/if}
</div>
