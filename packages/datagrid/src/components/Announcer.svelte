<!--
  A visually hidden live region (React's `Announcer`). Each message is cleared first and set on the next frame, so the
  same message twice in a row is read again. `announce` is exported, used through `bind:this`.
-->
<script lang="ts">
  import { onDestroy } from 'svelte';

  let text = $state('');
  let frame = 0;

  export function announce(next: string): void {
    text = '';
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      text = next;
    });
  }

  onDestroy(() => {
    if (frame) cancelAnimationFrame(frame);
  });
</script>

<div class="dg-sr" role="status" aria-live="polite" aria-atomic="true">{text}</div>
