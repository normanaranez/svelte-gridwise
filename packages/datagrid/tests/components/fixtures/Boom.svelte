<script lang="ts">
  let { fail, throwNull = false }: { fail: boolean; throwNull?: boolean } = $props();
  const check = () => {
    // React's `ThrowsNull` throws a non-Error value.
    if (throwNull) throw null;
    if (fail) throw new Error('x');
    return 'ok';
  };
</script>

<span>{check()}</span>
