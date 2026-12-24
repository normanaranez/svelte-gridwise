<!-- The code on the left is the exact file that renders the grid on the right (React's CodeToResult). -->
<script lang="ts">
  import CodeBlock from '#lib/CodeBlock.svelte';
  import ExampleFrame from '#lib/ExampleFrame.svelte';
  import { href } from '#lib/href.ts';
  import Icon from '#lib/site/Icon.svelte';
  import QuickStart from '../../examples/QuickStart.svelte';
  import source from '../../examples/QuickStart.svelte?raw';
  import Reveal from './Reveal.svelte';
</script>

<section class="ov-section" aria-labelledby="code">
  <div class="ov-container">
    <Reveal class="mx-auto max-w-2xl text-center">
      <p class="ov-eyebrow">From code to grid</p>
      <h2 id="code" class="ov-h2 mt-3">A few lines in, <span class="gw-gradient-text">a full grid out</span></h2>
      <p class="ov-lead mt-4">
        Columns and rows in, and you get sorting, filters, resizing, reordering, selection, export and keyboard navigation by default.
      </p>
    </Reveal>
    <div class="mt-12 grid items-stretch gap-5 lg:grid-cols-2">
      <Reveal class="gw-card flex min-w-0 flex-col overflow-hidden">
        <div class="flex items-center gap-2 border-b border-line px-4 py-2.5">
          <span class="size-2.5 rounded-full bg-gw-blue-500" aria-hidden="true"></span>
          <span class="size-2.5 rounded-full bg-gw-blue-800" aria-hidden="true"></span>
          <span class="size-2.5 rounded-full bg-gw-mint-500" aria-hidden="true"></span>
          <span class="ms-2 font-mono text-xs text-fg-muted">Team.svelte</span>
        </div>
        <div class="min-h-0 flex-1 px-3 [&>div]:my-3 [&>div]:border-0">
          <CodeBlock code={source.trim()} />
        </div>
      </Reveal>
      <Reveal delay={1} class="gw-card flex min-w-0 flex-col overflow-hidden">
        <div class="flex items-center justify-between border-b border-line px-4 py-2.5">
          <span class="font-mono text-xs text-fg-muted">Result</span>
          <a href={href('getting-started')} class="flex items-center gap-1 text-xs font-semibold text-link">Full guide <Icon name="arrow-right" /></a>
        </div>
        <div class="flex-1 p-4">
          <ExampleFrame><QuickStart /></ExampleFrame>
        </div>
      </Reveal>
    </div>
  </div>
</section>
