<script lang="ts">
  import { asset } from '$app/paths';
  import { href } from '../href';

  // The GridWise wordmark, linking home: navy lettering in light mode, white in dark mode (React's BrandLogo).
  let { class: className = '' }: { class?: string } = $props();
</script>

<a href={href('')} aria-label="GridWise home" class="flex shrink-0 items-center rounded-md {className}">
  <img src={asset('brand/wordmark-light.png')} alt="" width="136" height="28" class="h-7 w-auto dark:hidden" />
  <img src={asset('brand/wordmark-dark.png')} alt="" width="136" height="28" class="hidden h-7 w-auto dark:block" />
</a>
