<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
</script>

<h1 class="text-3xl font-bold">{page.status === 404 ? 'Page not found' : 'Something went wrong'}</h1>
<p class="mt-2 text-slate-600">
  {page.status === 404 ? "This page doesn't exist." : page.error?.message}
  <a class="underline" href={resolve('/')}>Back to the overview</a>
</p>
