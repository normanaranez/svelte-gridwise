<script lang="ts">
  import { theme, type ColorPreference } from '../theme.svelte';
  import Icon from './Icon.svelte';

  const NEXT: Record<ColorPreference, ColorPreference> = { system: 'light', light: 'dark', dark: 'system' };
  const ICON = { system: 'monitor', light: 'sun', dark: 'moon' } as const;
</script>

<!-- Cycles system → light → dark. The name says the current choice, so screen readers hear the state. -->
<button
  type="button"
  aria-label="Color theme: {theme.preference}"
  title="Theme: {theme.preference} (click for {NEXT[theme.preference]})"
  onclick={() => theme.set(NEXT[theme.preference])}
  class="flex size-9 items-center justify-center rounded-[var(--radius-control)] border border-line text-heading transition-colors hover:bg-hover"
>
  <Icon name={ICON[theme.preference]} />
</button>
