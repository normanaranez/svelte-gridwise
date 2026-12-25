<!-- Grid theme preset and text direction for every example on the site (React's ExampleSettings). -->
<script lang="ts">
  import { exampleSettings } from '../exampleSettings.svelte.ts';
  import { DOCS_THEME_NAMES, themeLabel, type DocsThemeName } from '../gridTheme.ts';

  let { showLabel = false }: { showLabel?: boolean } = $props();

  const control =
    'h-9 rounded-[var(--radius-control)] border border-line bg-page px-2.5 text-sm text-heading transition-colors hover:bg-hover';
</script>

<div class="flex items-center gap-2">
  <label class="flex items-center gap-2 text-sm">
    <span class={showLabel ? 'text-fg-muted' : 'sr-only'}>Grid theme</span>
    <select
      aria-label="Grid theme for examples"
      value={exampleSettings.themeName}
      onchange={(e) => exampleSettings.setThemeName(e.currentTarget.value as DocsThemeName)}
      class={control}
    >
      {#each DOCS_THEME_NAMES as t (t)}
        <option value={t}>{themeLabel(t)}</option>
      {/each}
    </select>
  </label>
  <button
    type="button"
    aria-pressed={exampleSettings.dir === 'rtl'}
    aria-label="Right-to-left examples"
    title="Show examples right-to-left"
    onclick={() => exampleSettings.setDir(exampleSettings.dir === 'rtl' ? 'ltr' : 'rtl')}
    class="{control} font-mono text-xs">{exampleSettings.dir.toUpperCase()}</button
  >
</div>
