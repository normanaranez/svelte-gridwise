<script lang="ts">
  import { useGridUi } from '../../../components/GridContext';
  import type { TextFilterOp, TextFilterValue } from '@gridwise/core';
  import Field, { inputClass, resync, type FilterEditorProps } from './shared.svelte';

  let { value, onChange, label }: FilterEditorProps<TextFilterValue> = $props();

  const ui = useGridUi();
  const t = $derived(ui.grid.locale);
  const op = $derived(value?.op ?? 'contains');
  const ops = $derived<[TextFilterOp, string][]>([
    ['contains', t.filterContains],
    ['notContains', t.filterNotContains],
    ['equals', t.filterEquals],
    ['startsWith', t.filterStartsWith],
    ['endsWith', t.filterEndsWith],
    ['blank', t.filterBlank],
    ['notBlank', t.filterNotBlank],
  ]);
  const needsValue = $derived(op !== 'blank' && op !== 'notBlank');
</script>

<div class="flex flex-col gap-2">
  <Field label={t.filterOperator}>
    <select
      class={inputClass}
      value={op}
      aria-label="{label} {t.filterOperator}"
      onchange={(e) => {
        const select = e.currentTarget;
        onChange({ kind: 'text', op: select.value as TextFilterOp, value: value?.value ?? '' });
        resync(select, op);
      }}
    >
      {#each ops as [o, l] (o)}<option value={o}>{l}</option>{/each}
    </select>
  </Field>
  {#if needsValue}
    <Field label={t.filterValue}>
      <input
        class={inputClass}
        value={value?.value ?? ''}
        aria-label="{label} {t.filterValue}"
        oninput={(e) => onChange({ kind: 'text', op, value: e.currentTarget.value })}
      />
    </Field>
  {/if}
</div>
