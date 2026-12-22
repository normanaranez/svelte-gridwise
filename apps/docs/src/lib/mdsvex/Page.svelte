<script lang="ts">
  import type { Snippet } from 'svelte';
  let { children }: { children: Snippet } = $props();
</script>

<article class="prose max-w-3xl [&_h1]:text-3xl [&_h1]:font-bold [&_p]:my-3 [&_pre]:rounded [&_pre]:bg-slate-100 [&_pre]:p-3">
  {@render children()}
</article>
