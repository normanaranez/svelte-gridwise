<script lang="ts">
  let { price }: { price: number } = $props();
  // Throws while rendering, as a broken custom cell would.
  const label = $derived.by(() => {
    if (price < 0) throw new Error('negative price');
    return '$' + price.toFixed(2);
  });
</script>

<span>{label}</span>
