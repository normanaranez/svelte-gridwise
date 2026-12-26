<script lang="ts">
  import { useGridUi } from '../../../components/GridContext';
  import type { NumberFilterOp, NumberFilterValue } from '@gridwise/core';
  import Field, { inputClass, resync, type FilterEditorProps } from './shared.svelte';

  let { value, onChange, label }: FilterEditorProps<NumberFilterValue> = $props();

  const toNum = (s: string): number | undefined => (s.trim() === '' ? undefined : Number(s));
  const ui = useGridUi();
  const t = $derived(ui.grid.locale);
  const op = $derived<NumberFilterOp>(value?.op ?? 'equals');
  const ops = $derived<[NumberFilterOp, string][]>([
    ['equals', t.filterEquals],
    ['notEquals', t.filterNotEquals],
    ['lessThan', t.filterLessThan],
    ['lessThanOrEqual', t.filterLessThanOrEqual],
    ['greaterThan', t.filterGreaterThan],
    ['greaterThanOrEqual', t.filterGreaterThanOrEqual],
    ['between', t.filterBetween],
    ['blank', t.filterBlank],
    ['notBlank', t.filterNotBlank],
  ]);
  const set = (patch: Partial<NumberFilterValue>) => onChange({ kind: 'number', ...value, op, ...patch });
</script>

<div class="flex flex-col gap-2">
  <Field label={t.filterOperator}>
    <select class={inputClass} value={op} aria-label="{label} {t.filterOperator}" onchange={(e) => {
        const select = e.currentTarget;
        set({ op: select.value as NumberFilterOp });
        resync(select, op);
      }}>
      {#each ops as [o, l] (o)}<option value={o}>{l}</option>{/each}
    </select>
  </Field>
  {#if op !== 'blank' && op !== 'notBlank'}
    <Field label={t.filterValue}>
      <input
        type="number"
        class={inputClass}
        value={value?.value ?? ''}
        aria-label="{label} {t.filterValue}"
        oninput={(e) => set({ value: toNum(e.currentTarget.value) })}
      />
    </Field>
  {/if}
  {#if op === 'between'}
    <Field label={t.filterValueTo}>
      <input
        type="number"
        class={inputClass}
        value={value?.valueTo ?? ''}
        aria-label="{label} {t.filterValueTo}"
        oninput={(e) => set({ valueTo: toNum(e.currentTarget.value) })}
      />
    </Field>
  {/if}
</div>
