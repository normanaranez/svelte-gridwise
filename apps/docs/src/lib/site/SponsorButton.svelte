<script lang="ts">
  import { BMC_URL, SPONSOR_URL } from '../site';
  import Icon from './Icon.svelte';

  // React's SponsorButton and CoffeeButton. The coffee label shows on wide screens; narrower ones keep it for screen
  // readers only.
  let { kind = 'sponsor' }: { kind?: 'sponsor' | 'coffee' } = $props();

  const pill =
    'group flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-line px-3 text-sm font-medium text-heading transition-colors hover:bg-hover';
  const icon = 'text-gw-blue-700 transition-transform group-hover:scale-110 dark:text-gw-mint-400';
</script>

{#if kind === 'sponsor'}
  <a href={SPONSOR_URL} target="_blank" rel="noreferrer" class={pill}><span class={icon}><Icon name="heart" /></span>Sponsor</a>
{:else}
  <a href={BMC_URL} target="_blank" rel="noreferrer" class={pill} title="Buy me a coffee"
    ><span class={icon}><Icon name="coffee" /></span><span class="sr-only xl:not-sr-only">Buy me a coffee</span></a
  >
{/if}
