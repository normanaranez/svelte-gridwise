<!--
  `<Example name="Pinning" title="…" />` renders examples/Pinning.svelte with that file's own source (React's Example and
  LiveExample): a card with the title and file name, a Preview/Code switch, the live demo in the site's colour mode, and
  the source highlighted by CodeBlock. `files={['RatingEditor']}` adds the sources of the example's own components
  (a React example defines them in its one file; a Svelte component needs a file of its own).
-->
<script lang="ts">
  import type { Component } from 'svelte';
  import CodeBlock from './CodeBlock.svelte';
  import { provideExampleColorMode } from './exampleColorMode';
  import { theme } from './theme.svelte.ts';

  let { name, title, files = [] }: { name: string; title?: string; files?: string[] } = $props();

  // Eager, unlike React's lazy(): every page is prerendered, and the demo must be in that HTML (docs-shell.spec).
  const modules = import.meta.glob<{ default: Component }>('../examples/*.svelte', { eager: true });
  const sources = import.meta.glob<string>('../examples/*.svelte', { query: '?raw', import: 'default', eager: true });

  const path = $derived(`../examples/${name}.svelte`);
  const Demo = $derived(modules[path]?.default);
  const source = $derived(sources[path] ?? '');
  const file = $derived(`${name}.svelte`);
  const extras = $derived(files.map((f) => ({ file: `${f}.svelte`, source: sources[`../examples/${f}.svelte`] ?? '' })));

  // A generated id, not one from the title as React's: a title can repeat on a page or match a heading's id.
  const headingId = $props.id();

  let tab = $state<'preview' | 'code'>('preview');
  const TABS = [
    { id: 'preview', label: 'Preview' },
    { id: 'code', label: 'Code' },
  ] as const;

  provideExampleColorMode({
    get current() {
      return theme.mode;
    },
  });
</script>

{#if Demo}
  <section class="not-prose gw-card my-8 overflow-hidden" aria-labelledby={headingId} data-example={name}>
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
      <div class="flex items-baseline gap-2">
        <h3 id={headingId} class="text-sm font-bold text-heading">{title ?? name}</h3>
        <span class="font-mono text-xs text-fg-muted">{file}</span>
      </div>
      <div role="tablist" aria-label="Example view" class="flex gap-1 rounded-[var(--radius-control)] border border-line p-0.5 text-xs">
        {#each TABS as t (t.id)}
          <button
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onclick={() => (tab = t.id)}
            class="rounded-md px-3 py-1 font-medium transition-colors {tab === t.id ? 'bg-gw-blue-600 text-white' : 'text-fg-muted hover:text-heading'}"
            >{t.label}</button
          >
        {/each}
      </div>
    </div>
    {#if tab === 'preview'}
      <div class="bg-page p-3 sm:p-4" data-example-demo data-theme-ready={theme.started || undefined}><Demo /></div>
    {:else}
      <div class="px-4"><CodeBlock code={source} /></div>
      {#each extras as extra (extra.file)}
        <div class="border-t border-line px-4 pt-3">
          <p class="font-mono text-xs text-fg-muted">{extra.file}</p>
          <CodeBlock code={extra.source} />
        </div>
      {/each}
    {/if}
  </section>
{:else}
  <p class="text-rose-600">Unknown example “{name}”.</p>
{/if}
