<script lang="ts">
  import type { Snippet } from 'svelte';

  /** Callout box for tips and pitfalls (React's mdxComponents `Callout`). */
  let { kind = 'note', children }: { kind?: 'note' | 'warning'; children: Snippet } = $props();

  const styles = {
    note: 'border-blue-300 bg-blue-50 text-blue-950 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-100',
    warning: 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100',
  };
</script>

<div role="note" class="my-4 rounded-lg border px-4 py-3 text-sm [&_a]:text-inherit {styles[kind]}">
  {@render children()}
</div>
