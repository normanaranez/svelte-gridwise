<script lang="ts" module>
  // The changelog file's own title (`# @gridwise/svelte`) would be a second h1 under the page's (Vue's PackageChangelog
  // drops it the same way): an element named export of a template's module script replaces that element.
  export { default as h1 } from './Nothing.svelte';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  let { children }: { children: Snippet } = $props();
</script>

<!-- The template of packages/datagrid/CHANGELOG.md (vite.config.ts), rendered inside the changelog page's article. -->
{@render children()}
