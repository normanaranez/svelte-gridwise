<!-- A custom editor with two focusable buttons and no input, for keys and focus moves inside an editor. -->
<script lang="ts">
  import type { CellEditorProps } from '../../../src';

  let { value, onChange, ariaLabel }: CellEditorProps = $props();
</script>

<button type="button" aria-label={ariaLabel} onclick={() => onChange((value as number) - 1)}>−</button><button
  type="button"
  aria-label="More"
  onclick={() => onChange((value as number) + 1)}>+</button
>
