<!-- React's CellEditing test `Stars` editor: a button that bumps the value and commits with a move down. -->
<script lang="ts">
  import type { CellEditorProps } from '../../../src';

  let { value, onChange, onCommit, ariaLabel }: CellEditorProps = $props();
</script>

<button
  type="button"
  aria-label={ariaLabel}
  onclick={() => {
    onChange((value as number) + 1);
    onCommit('down');
  }}>{String(value)}</button
>
