<script lang="ts">
  import type { Snippet } from 'svelte';
  let { children }: { children: Snippet } = $props();
</script>

<!-- The template every .svx page renders in (vite.config.ts); React's DocLayout wraps its MDX the same way. -->
<article class="prose-docs max-w-none">
  {@render children()}
</article>
