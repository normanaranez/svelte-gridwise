<!-- Shows every CellEditorProps member it gets, with buttons for the ones that are actions. -->
<script lang="ts">
  import type { CellEditorProps } from '../../../src';

  let { value, row, columnId, onChange, onCommit, onCancel, error, options, ariaLabel, initialText }: CellEditorProps = $props();
</script>

<div data-probe-editor data-col={columnId}>
  <span data-probe="row">{(row as { name: string }).name}</span>
  <span data-probe="value">{String(value)}</span>
  <span data-probe="initial">{initialText ?? ''}</span>
  <span data-probe="error">{error ?? ''}</span>
  <span data-probe="options">{(options ?? []).map((o) => o.label).join(',')}</span>
  <button type="button" aria-label={ariaLabel} onclick={() => onChange('changed')}>change</button>
  <button type="button" onclick={() => onCommit()}>commit</button>
  <button type="button" onclick={() => onCancel()}>cancel</button>
</div>
