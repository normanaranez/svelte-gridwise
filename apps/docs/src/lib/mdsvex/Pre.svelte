<script lang="ts">
  import type { Snippet } from 'svelte';
  import CodeBlock from '../CodeBlock.svelte';

  // mdsvex replaces each fenced code block's <pre> with this (mdsvex/components.ts): `code` is the raw text for the
  // copy button, `children` the shiki markup highlighted at build time (vite.config.ts).
  let { code, lang, children }: { code: string; lang?: string; meta?: string; children: Snippet } = $props();
</script>

<CodeBlock {code} {lang}>{@render children()}</CodeBlock>
