<!--
  React's `Checkbox` (exported from `SelectionColumn.tsx`; group rows use it too). Controlled like React's: after a click
  the box shows the state again, so a click that changes nothing (a rejected row) doesn't stay ticked. Not
  `preventDefault`: the browser undoes a cancelled toggle after the update, which would undo a real change (Vue's lesson).
-->
<script lang="ts">
  let {
    checked,
    indeterminate = false,
    onChange,
    label,
    disabled = false,
  }: {
    checked: boolean;
    indeterminate?: boolean;
    onChange: (e: MouseEvent) => void;
    label: string;
    disabled?: boolean;
  } = $props();

  // `indeterminate` is a DOM property only.
  const mixed = (node: HTMLInputElement) => {
    node.indeterminate = indeterminate;
  };
</script>

<input
  {@attach mixed}
  type="checkbox"
  class="size-4 cursor-pointer accent-[var(--dg-accent)]"
  {checked}
  {disabled}
  aria-label={label}
  readonly
  onmousedown={(e) => e.stopPropagation()}
  onclick={(e) => {
    e.stopPropagation();
    const node = e.currentTarget;
    onChange(e);
    // Props read live: they already show the state the change left.
    node.checked = checked;
    node.indeterminate = indeterminate;
  }}
/>
