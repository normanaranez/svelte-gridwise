<!-- React's `filters/shared.tsx`: the labelled field every filter editor uses, its input class and props type. -->
<script lang="ts" module>
  export const inputClass =
    'h-8 w-full rounded-dg border border-dg-input-border bg-dg-input px-2 text-dg-text outline-none focus-visible:border-dg-accent';

  /**
   * Puts a select back on the operator the grid applies. React's controlled `<select value={op}>` snaps back when a
   * change leaves the filter as it was (an operator picked before any value: the empty filter is dropped); Svelte
   * writes `value` only when `op` changes, so the user's pick would stay on screen while another op filters.
   */
  export function resync(select: HTMLSelectElement, op: string) {
    if (select.value !== op) select.value = op;
  }

  export interface FilterEditorProps<TValue> {
    value: TValue | undefined;
    onChange: (value: TValue | undefined) => void;
    label: string;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';

  let { label, children }: { label: string; children: Snippet } = $props();
</script>

<label class="flex flex-col gap-1 text-xs text-dg-muted">
  <span>{label}</span>
  {@render children()}
</label>
