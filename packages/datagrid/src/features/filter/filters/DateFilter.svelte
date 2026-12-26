<script lang="ts">
  import { useGridUi } from '../../../components/GridContext';
  import type { DateFilterOp, DateFilterValue } from '@gridwise/core';
  import Field, { inputClass, resync, type FilterEditorProps } from './shared.svelte';

  let { value, onChange, label }: FilterEditorProps<DateFilterValue> = $props();

  const PRESETS: DateFilterOp[] = ['today', 'last7Days', 'thisMonth'];
  const ui = useGridUi();
  const t = $derived(ui.grid.locale);
  const op = $derived<DateFilterOp>(value?.op ?? 'on');
  const ops = $derived<[DateFilterOp, string][]>([
    ['on', t.filterOn],
    ['before', t.filterBefore],
    ['after', t.filterAfter],
    ['between', t.filterBetween],
    ['today', t.filterToday],
    ['last7Days', t.filterLast7Days],
    ['thisMonth', t.filterThisMonth],
    ['blank', t.filterBlank],
    ['notBlank', t.filterNotBlank],
  ]);
  const set = (patch: Partial<DateFilterValue>) => onChange({ kind: 'date', op, ...value, ...patch });
</script>

<div class="flex flex-col gap-2">
  <div class="flex flex-wrap gap-1" role="group" aria-label={label}>
    {#each PRESETS as p (p)}
      <button
        type="button"
        aria-pressed={op === p}
        onclick={() => onChange({ kind: 'date', op: p })}
        class="rounded-dg border px-2 py-0.5 text-xs {op === p ? 'border-dg-accent bg-dg-accent text-dg-accent-text' : 'border-dg-input-border'}"
      >
        {ops.find(([o]) => o === p)?.[1]}
      </button>
    {/each}
  </div>
  <Field label={t.filterOperator}>
    <select class={inputClass} value={op} aria-label="{label} {t.filterOperator}" onchange={(e) => {
        const select = e.currentTarget;
        set({ op: select.value as DateFilterOp });
        resync(select, op);
      }}>
      {#each ops as [o, l] (o)}<option value={o}>{l}</option>{/each}
    </select>
  </Field>
  {#if !PRESETS.includes(op) && op !== 'blank' && op !== 'notBlank'}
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
