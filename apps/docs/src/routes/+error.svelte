<script lang="ts">
  import { page } from '$app/state';
  import { href } from '#lib/href.ts';
</script>

<article class="prose-docs max-w-none">
  <h1>{page.status === 404 ? 'Page not found' : 'Something went wrong'}</h1>
  <p>
    {page.status === 404 ? "This page doesn't exist." : page.error?.message}
    <a href={href('')}>Back to the overview</a>
  </p>
</article>
