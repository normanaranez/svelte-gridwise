<!--
  React's `ViewsPanel.tsx`: saved views. Switch, save, save as new, rename, duplicate, delete and set default. The
  sidebar's Views tab and the toolbar's Views popover both render it.
-->
<script lang="ts">
  import { useGridUi } from '../GridContext';
  import { inputClass } from '../../features/filter/filters/shared.svelte';
  import Icon from '../Icon.svelte';

  let { onApplied }: { onApplied?: (() => void) | undefined } = $props();

  // The same small, muted icon buttons as the header cells' filter and menu buttons.
  const iconBtn = 'rounded p-1 text-dg-muted hover:bg-dg-bg hover:text-dg-text';
  // The same text buttons as the Columns panel's "Reset columns".
  const textBtn = 'shrink-0 rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover';

  const { grid } = useGridUi();
  const views = grid.views;
  const t = $derived(grid.locale);
  let newName = $state('');
  let renaming = $state<string | null>(null);
  let renameText = $state('');
  // Delete takes a second click: the first one arms the button.
  let armed = $state<string | null>(null);
  const active = $derived(views.activeView);

  const focusOnMount = (el: HTMLElement) => el.focus();

  // Svelte removes a closing panel's DOM before its teardown runs, and Chrome blurs the focused rename field as it
  // goes; React's root listener never sees that blur, so React drops the half-typed name. A blur saves a microtask
  // later, only if the panel is still mounted and still renaming that view.
  let mounted = true;
  $effect(() => () => {
    mounted = false;
  });
  const blurRename = (id: string) =>
    queueMicrotask(() => {
      if (mounted && renaming === id) submitRename(id);
    });

  const submitRename = (id: string) => {
    if (renameText.trim()) views.rename(id, renameText.trim());
    renaming = null;
  };
</script>

<div class="flex flex-col gap-2 p-2">
  <ul class="flex flex-col" aria-label={t.views}>
    {#if views.state.views.length === 0}<li class="px-2 py-3 text-center text-xs text-dg-muted">{t.noView}</li>{/if}
    {#each views.state.views as v (v.id)}
      {const isActive = $derived(v.id === views.state.activeViewId)}
      {const isDefault = $derived(v.id === views.state.defaultViewId)}
      <li class="group/view flex items-center gap-1.5 rounded-dg px-1.5 py-1 hover:bg-dg-hover focus-within:bg-dg-hover">
        <span aria-hidden="true" class="flex w-4 shrink-0 justify-center text-dg-accent">
          {#if isActive}<Icon name="check" />{/if}
        </span>
        {#if renaming === v.id}
          <form
            class="min-w-0 flex-1"
            onsubmit={(e) => {
              e.preventDefault();
              submitRename(v.id);
            }}
          >
            <!-- Escape and Enter end renaming first, so the blur that follows as the field goes saves nothing. -->
            <input
              {@attach focusOnMount}
              class={inputClass}
              aria-label="{t.renameView} {v.name}"
              bind:value={renameText}
              onkeydown={(e) => {
                if (e.key !== 'Escape') return;
                e.preventDefault();
                e.stopPropagation();
                renaming = null;
              }}
              onblur={() => blurRename(v.id)}
            />
          </form>
        {:else}
          <button
            type="button"
            aria-current={isActive || undefined}
            class="flex min-w-0 flex-1 items-center gap-1.5 py-0.5 text-start {isActive ? 'font-semibold' : ''}"
            onclick={() => {
              views.apply(v.id);
              onApplied?.();
            }}
            ><span class="truncate">{v.name}</span>{#if isActive && views.modified}<span
                class="size-2 shrink-0 rounded-full bg-dg-accent"
                role="img"
                aria-label={t.viewModified}
                title={t.viewModified}
              ></span>{/if}{#if isDefault}<span class="flex shrink-0 items-center gap-0.5 text-xs font-normal text-dg-muted"
                ><Icon name="star" width={10} height={10} fill="currentColor" />{t.defaultView}</span
              >{/if}{#if v.readOnly}<span class="shrink-0 text-xs font-normal text-dg-muted">{t.builtIn}</span>{/if}</button
          >
          <span
            class="flex shrink-0 items-center opacity-0 group-hover/view:opacity-100 group-focus-within/view:opacity-100 [@media(hover:none)]:opacity-100 {armed ===
            v.id
              ? 'opacity-100'
              : ''}"
          >
            {#if !v.readOnly}
              <button
                type="button"
                class={iconBtn}
                aria-label="{t.renameView} {v.name}"
                title={t.renameView}
                onclick={() => {
                  renaming = v.id;
                  renameText = v.name;
                }}
              >
                <Icon name="pencil" />
              </button>
            {/if}
            <button type="button" class={iconBtn} aria-label="{t.duplicateView} {v.name}" title={t.duplicateView} onclick={() => views.duplicate(v.id)}>
              <Icon name="copy" />
            </button>
            <button
              type="button"
              class={iconBtn}
              aria-label="{t.setDefaultView} {v.name}"
              aria-pressed={isDefault}
              title={t.setDefaultView}
              onclick={() => views.setDefault(isDefault ? null : v.id)}
            >
              <Icon name="star" fill={isDefault ? 'currentColor' : 'none'} />
            </button>
            {#if !v.readOnly}
              <button
                type="button"
                class={armed === v.id ? 'rounded px-1.5 py-0.5 text-xs font-medium text-dg-danger hover:bg-dg-bg' : `${iconBtn} hover:text-dg-danger`}
                aria-label="{t.deleteView} {v.name}"
                title={t.deleteView}
                onblur={() => (armed = null)}
                onclick={() => {
                  if (armed === v.id) {
                    views.remove(v.id);
                    armed = null;
                  } else armed = v.id;
                }}>{#if armed === v.id}{t.deleteView}{:else}<Icon name="trash" />{/if}</button
              >
            {/if}
          </span>
        {/if}
      </li>
    {/each}
  </ul>
  {#if active && !active.readOnly && views.modified}
    <div class="flex items-center gap-2 border-t border-dg-border ps-2 pt-2">
      <span class="min-w-0 flex-1 truncate text-xs text-dg-muted">{t.viewModified}</span>
      <button type="button" class={textBtn} onclick={() => views.saveActive()}>{t.saveView} “{active.name}”</button>
    </div>
  {/if}
  <form
    class="flex gap-1 border-t border-dg-border pt-2"
    onsubmit={(e) => {
      e.preventDefault();
      views.saveAsNew(newName.trim() || t.newViewName);
      newName = '';
    }}
  >
    <input class={inputClass} aria-label={t.viewName} placeholder={t.newViewName} bind:value={newName} />
    <button type="submit" class={textBtn}>{t.saveAsNewView}</button>
  </form>
</div>
