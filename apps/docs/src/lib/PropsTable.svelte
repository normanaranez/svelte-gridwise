<!-- `<PropsTable of="DataGridProps" />`: a props/fields table generated from the library's types (React's PropsTable). -->
<script lang="ts">
  import { api, type ApiMember } from './api';
  import { soonMembers } from './apiSoon';

  /** `only` picks and orders members; `exclude` drops some (React's props). */
  let { of, only, exclude }: { of: string; only?: string[]; exclude?: string[] } = $props();

  const entry = $derived(api[of]);
  const members = $derived.by(() => {
    let list = entry?.members ?? [];
    if (only) list = only.map((n) => list.find((m) => m.name === n)).filter((m): m is ApiMember => !!m);
    if (exclude) list = list.filter((m) => !exclude.includes(m.name));
    return list;
  });
  const soon = $derived(soonMembers(of));
</script>

{#if !entry}
  <p class="text-rose-600">Unknown type “{of}”.</p>
{:else}
  <!-- A wide table scrolls in this box, which takes the focus so the keyboard can scroll it (axe scrollable-region-focusable). -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="not-prose my-4 overflow-x-auto rounded-lg border border-line focus-visible:-outline-offset-2" data-props-table={of} tabindex="0">
    <table class="w-full text-sm">
      <caption class="sr-only">{of}</caption>
      <thead class="bg-surface text-start text-heading">
        <tr>
          <th scope="col" class="px-3 py-2 text-start font-semibold">Name</th>
          <th scope="col" class="px-3 py-2 text-start font-semibold">Type</th>
          <th scope="col" class="px-3 py-2 text-start font-semibold">Description</th>
        </tr>
      </thead>
      <tbody>
        {#each members as m (m.name)}
          <tr class="border-t border-line align-top">
            <td class="px-3 py-2 font-mono text-xs whitespace-nowrap text-heading"
              >{m.name}{#if !m.optional}<span class="text-rose-600 dark:text-rose-400" title="required"> *</span>{/if}{#if soon.includes(m.name)}
                <span
                  data-soon
                  class="ms-1.5 rounded-full border border-line px-1.5 font-sans text-[10px] font-semibold tracking-wide text-fg-muted uppercase"
                  >Soon</span
                >{/if}</td
            >
            <td class="max-w-xs px-3 py-2 font-mono text-xs break-words text-fg-muted">{m.type}</td>
            <td class="px-3 py-2 text-fg">
              {#if m.deprecated !== undefined}
                <span class="font-semibold text-heading">Deprecated.</span>
                {m.deprecated}
              {:else if m.description}
                {m.description}
              {:else}
                <span class="text-fg-muted">—</span>
              {/if}
              {#if m.defaultValue}
                <div class="mt-1 text-xs text-fg-muted">Default: <code>{m.defaultValue}</code></div>
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
