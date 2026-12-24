<!-- React's `filters/shared.tsx`: the labelled field every filter editor uses, its input class and props type. -->
<script lang="ts" module>
  export const inputClass =
    'h-8 w-full rounded-dg border border-dg-input-border bg-dg-input px-2 text-dg-text outline-none focus-visible:border-dg-accent';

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
