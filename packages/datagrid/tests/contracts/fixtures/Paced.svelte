<!-- Spike S4 fixture: the grid's pacing (React's useDebouncedCallback / useThrottledCallback options). -->
<script lang="ts">
  import { createDebouncer, createThrottler } from '@tanstack/svelte-pacer';

  let {
    wait = 300,
    ondebounced,
    onthrottled,
    expose,
  }: {
    wait?: number;
    ondebounced: (v: string) => void;
    onthrottled: (v: number) => void;
    expose: (api: { debounce: (v: string) => void; throttle: (v: number) => void }) => void;
  } = $props();

  // svelte-ignore state_referenced_locally
  const debouncer = createDebouncer((v: string) => ondebounced(v), { wait });
  const throttler = createThrottler((v: number) => onthrottled(v), { wait: 16, leading: true, trailing: true });

  // svelte-ignore state_referenced_locally
  expose({ debounce: (v) => debouncer.maybeExecute(v), throttle: (v) => throttler.maybeExecute(v) });
</script>
