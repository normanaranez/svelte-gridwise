<!-- `<Example name="BasicGrid" />` renders examples/BasicGrid.svelte with that file's own source. -->
<script lang="ts">
  import type { Component } from 'svelte';

  let { name, title }: { name: string; title?: string } = $props();

  const modules = import.meta.glob<{ default: Component }>('../examples/*.svelte', { eager: true });
  const sources = import.meta.glob<string>('../examples/*.svelte', { query: '?raw', import: 'default', eager: true });

  const path = $derived(`../examples/${name}.svelte`);
  const Demo = $derived(modules[path]?.default);
  const source = $derived(sources[path] ?? '');
</script>

{#if Demo}
  <figure class="my-6 overflow-hidden rounded-xl border border-slate-200" data-example={name}>
    <figcaption class="border-b border-slate-200 px-4 py-2 text-sm font-medium">{title ?? name}</figcaption>
    <div class="p-4"><Demo /></div>
    <details class="border-t border-slate-200">
      <summary class="cursor-pointer px-4 py-2 text-sm">{name}.svelte</summary>
      <pre class="overflow-x-auto bg-slate-50 p-4 text-xs"><code>{source}</code></pre>
    </details>
  </figure>
{:else}
  <p class="text-rose-600">Unknown example “{name}”.</p>
{/if}
