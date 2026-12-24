<!-- React's `GlobalSearch.tsx`: quick search across all columns, debounced so typing doesn't refilter on every key. -->
<script lang="ts">
  import { createDebouncer } from '@tanstack/svelte-pacer';
  import { untrack } from 'svelte';
  import { useGridUi } from '../../components/GridContext';
  import Icon from '../../components/Icon.svelte';

  let { wait = 250 }: { wait?: number } = $props();

  const ui = useGridUi();
  const grid = ui.grid;
  const current = $derived(grid.config.globalFilter ?? '');
  // The box shows what the user typed until the committed search changes, whatever it changes to (the chip, "Clear
  // all", setSearch, undo); the change also becomes the latest text. React syncs both in an effect on `current`.
  // Comparing values instead can't tell "cleared back to the old text" from "unchanged".
  let typed = $state<string | null>(null);
  const text = $derived(typed ?? current);
  // The latest text the user wants; a debounced commit for older text is dropped, so clearing with Escape (or a
  // search set from outside) isn't undone by a commit still waiting from typing.
  let latest = '';
  $effect.pre(() => {
    const next = current;
    untrack(() => {
      typed = null;
      latest = next;
    });
  });
  // svelte-ignore state_referenced_locally
  const commit = createDebouncer(
    (v: string) => {
      if (v === latest) grid.actions.setGlobalFilter(v);
    },
    { wait },
  );
  const clear = () => {
    latest = '';
    typed = null;
    grid.actions.setGlobalFilter('');
  };
  const searchInput = (node: HTMLInputElement) => {
    ui.searchRef.current = node;
    return () => {
      if (ui.searchRef.current === node) ui.searchRef.current = null;
    };
  };
</script>

<div class="relative flex items-center">
  <Icon name="search" class="pointer-events-none absolute start-2 text-dg-muted" />
  <!-- React and Vue both write role="searchbox"; kept so the markup matches theirs. -->
  <!-- svelte-ignore a11y_no_redundant_roles -->
  <input
    {@attach searchInput}
    type="search"
    role="searchbox"
    aria-label={grid.locale.search}
    placeholder={grid.locale.searchPlaceholder}
    value={text}
    oninput={(e) => {
      const v = e.currentTarget.value;
      latest = v;
      typed = v;
      commit.maybeExecute(v);
    }}
    onkeydown={(e) => {
      if (e.key === 'Escape' && text) {
        e.stopPropagation();
        clear();
      }
    }}
    class="h-8 w-56 rounded-dg border border-dg-input-border bg-dg-input ps-7 pe-7 text-dg-text outline-none placeholder:text-dg-muted focus-visible:border-dg-accent [&::-webkit-search-cancel-button]:hidden"
  />
  {#if text}
    <button
      type="button"
      aria-label={grid.locale.clearSearch}
      onclick={() => {
        clear();
        ui.searchRef.current?.focus();
      }}
      class="absolute end-1.5 rounded p-0.5 text-dg-muted hover:bg-dg-hover"
    >
      <Icon name="close" />
    </button>
  {/if}
</div>
