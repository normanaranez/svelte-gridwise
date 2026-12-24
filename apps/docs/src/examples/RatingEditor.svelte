<!-- A 0–5 rating slider for CustomEditor.svelte. Enter saves, Escape cancels, Tab saves and moves on. -->
<script lang="ts">
  import type { CellEditorProps } from '@gridwise/svelte';

  // The grid focuses the editor's first focusable element when editing starts.
  let { value, onChange, onCommit, onCancel, ariaLabel }: CellEditorProps = $props();
  const rating = $derived(typeof value === 'number' ? value : 0);
</script>

<div style:display="flex" style:align-items="center" style:gap="6px" style:width="100%" style:padding="0 6px">
  <input
    type="range"
    min={0}
    max={5}
    step={0.5}
    value={rating}
    aria-label={ariaLabel}
    style:flex="1"
    oninput={(e) => onChange(Number(e.currentTarget.value))}
    onkeydown={(e) => {
      if (e.key === 'Enter') onCommit('down');
      else if (e.key === 'Escape') onCancel();
      else if (e.key === 'Tab') {
        e.preventDefault();
        onCommit(e.shiftKey ? 'previous' : 'next');
      }
    }}
  />
  <output style:width="28px" style:text-align="right">{rating.toFixed(1)}</output>
</div>
