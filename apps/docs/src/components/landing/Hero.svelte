<!-- React's hero, for the Svelte package: the pill links the first release's changelog where React's announces a feature. -->
<script lang="ts">
  import { href } from '#lib/href.ts';
  import InstallTabs from '#lib/InstallTabs.svelte';
  import Icon from '#lib/site/Icon.svelte';
  import LiveMarket from '../overview/LiveMarket.svelte';
</script>

<section class="ov-hero" aria-labelledby="hero-title">
  <div class="ov-container flex flex-col items-center text-center">
    <a href={href('changelog')} class="ov-pill-badge transition-colors hover:border-gw-blue-500">
      <span class="ov-new">New</span>
      1.0 is stable: every feature of the React grid
      <span aria-hidden="true" class="text-link">→</span>
    </a>
    <h1 id="hero-title" class="ov-title mt-6 max-w-4xl">The fast, flexible <span class="gw-gradient-text">Svelte data grid</span></h1>
    <p class="ov-lead mt-5 max-w-2xl">
      The Svelte 5 edition of GridWise: sort, filter, group and scroll a hundred thousand rows of live data with the same options
      and look as the React grid. Built on TanStack Table and TanStack Virtual, styled with Tailwind and typed from end to end. Free
      and MIT licensed.
    </p>
    <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
      <a href={href('getting-started')} class="ov-btn gw-btn-primary">Get started <Icon name="arrow-right" /></a>
      <a href={href('playground')} class="ov-btn ov-btn-secondary">Try the playground</a>
    </div>
    <InstallTabs class="mt-8 w-full max-w-lg text-start" />
  </div>
  <div class="ov-container mt-14">
    <div class="ov-frame">
      <LiveMarket />
    </div>
  </div>
</section>
