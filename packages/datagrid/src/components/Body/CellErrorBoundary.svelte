<!--
  Catches errors thrown by a custom cell renderer so one cell can't crash the grid (React's error boundary class →
  `<svelte:boundary>`). Changing `resetKey` (the cell value) retries a failed cell, as React's
  `getDerivedStateFromProps` reset does; a cell that rendered is never re-created.
-->
<script lang="ts">
  import { untrack, type Snippet } from 'svelte';

  let {
    fallback,
    onError,
    resetKey,
    children,
  }: {
    fallback: Snippet;
    onError?: (error: unknown) => void;
    /** Changing the key (e.g. the cell value) retries rendering. */
    resetKey?: unknown;
    children: Snippet;
  } = $props();

  // The boundary's reset, held while it shows the fallback. The key is compared by hand: a parent re-render can re-run
  // this effect with the same key, and only a new key retries (React compares `props.resetKey !== state.resetKey`).
  let reset: (() => void) | null = null;
  // svelte-ignore state_referenced_locally
  let lastKey = resetKey;
  $effect.pre(() => {
    const key = resetKey;
    untrack(() => {
      if (key === lastKey) return;
      lastKey = key;
      const retry = reset;
      reset = null;
      retry?.();
    });
  });
</script>

<svelte:boundary
  onerror={(error, retry) => {
    reset = retry;
    onError?.(error ?? new Error('Unknown render error'));
  }}
>
  {@render children()}
  {#snippet failed()}{@render fallback()}{/snippet}
</svelte:boundary>
