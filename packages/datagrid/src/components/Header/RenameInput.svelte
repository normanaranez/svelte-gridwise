<!--
  Text box in place of a header's title. Enter or leaving it saves, Escape cancels, an empty name restores the original.
-->
<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { on } from 'svelte/events';
  import { useGridUi } from '../GridContext';

  let { id, onClose }: { id: string; onClose: () => void } = $props();

  const { grid } = useGridUi();
  const label = untrack(() => grid.getLabel(id));
  let done = false;

  const finish = (input: HTMLInputElement, save: boolean, refocus: boolean) => {
    if (done) return;
    done = true;
    if (save) grid.actions.renameColumn(id, input.value);
    if (refocus) input.closest<HTMLElement>('[role="columnheader"]')?.focus();
    onClose();
  };
  const stop = (e: Event) => e.stopPropagation();
  // Native listeners: the header's dnd-kit sensors must not see presses or Space (as `stopEvents`), and a delegated
  // `onkeydown` wouldn't run once the native event is stopped.
  const field = (input: HTMLInputElement) => {
    // After the tick: a closing menu gives focus back to its button first, which would blur the text box.
    void tick().then(() => {
      input.focus();
      input.select();
    });
    const off = [
      on(input, 'click', stop),
      on(input, 'pointerdown', stop),
      on(input, 'contextmenu', stop),
      on(input, 'keydown', (e) => {
        e.stopPropagation();
        // Enter that picks an IME suggestion belongs to the text.
        if (e.isComposing) return;
        if (e.key !== 'Enter' && e.key !== 'Escape') return;
        e.preventDefault();
        finish(input, e.key === 'Enter', true);
      }),
      on(input, 'blur', () => finish(input, true, false)),
    ];
    return () => off.forEach((f) => f());
  };
</script>

<input
  {@attach field}
  type="text"
  value={label}
  aria-label={grid.locale.columnName(label)}
  class="w-full min-w-0 cursor-text rounded border border-dg-accent bg-dg-bg px-1 py-0.5 text-dg-text outline-none select-text"
  style:font="inherit"
/>
