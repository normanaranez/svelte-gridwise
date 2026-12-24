<!-- React's EditingReviewFixes test `Spin` editor: a focusable div that records the keys it receives in `seen`. -->
<script lang="ts" module>
  /** Keys the editor received; the test clears it first (React's closure array). */
  export const seen: string[] = [];
</script>

<script lang="ts">
  import type { CellEditorProps } from '../../../src';

  let { ariaLabel }: CellEditorProps = $props();
</script>

<div role="spinbutton" tabindex="0" aria-label={ariaLabel} aria-valuenow={0} onkeydown={(e) => seen.push(e.key)}></div>
