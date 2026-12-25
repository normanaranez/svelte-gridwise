<script lang="ts">
  import ExampleSettings from './site/ExampleSettings.svelte';
  import FrameworkSwitcher from './site/FrameworkSwitcher.svelte';
  import RepoLinks from './site/RepoLinks.svelte';
  import Icon from './site/Icon.svelte';
  import SponsorButton from './site/SponsorButton.svelte';
  import SideNav from './SideNav.svelte';

  /** Slide-out navigation for small screens (React's Drawer): focus moves in, Escape closes, focus goes back. */
  let { open, onclose }: { open: boolean; onclose: () => void } = $props();

  let panel = $state<HTMLDivElement>();

  $effect(() => {
    if (!open || !panel) return;
    const opener = document.activeElement as HTMLElement | null;
    panel.querySelector<HTMLElement>('button, a, input')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onclose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      opener?.focus();
    };
  });
</script>

{#if open}
  <div class="fixed inset-0 z-50 lg:hidden">
    <div class="gw-fade-in absolute inset-0 bg-gw-navy-950/60 backdrop-blur-sm" onclick={onclose} aria-hidden="true"></div>
    <div
      id="site-drawer"
      bind:this={panel}
      role="dialog"
      aria-modal="true"
      aria-label="Navigation"
      class="gw-slide-in absolute inset-y-0 start-0 flex w-[min(20rem,88vw)] flex-col gap-5 overflow-auto border-e border-line bg-page p-4"
    >
      <div class="flex items-center justify-between">
        <span class="font-display font-bold text-heading">Menu</span>
        <button
          type="button"
          aria-label="Close navigation"
          onclick={onclose}
          class="flex size-9 items-center justify-center rounded-[var(--radius-control)] text-heading hover:bg-hover"
        >
          <Icon name="close" />
        </button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <RepoLinks />
        <SponsorButton />
      </div>
      <FrameworkSwitcher class="self-start" />
      <ExampleSettings showLabel />
      <SideNav onnavigate={onclose} />
    </div>
  </div>
{/if}
