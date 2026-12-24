<!-- React's `MenuList` (in `Menu.tsx`): the items of a menu, also used inside other popovers. -->
<script lang="ts">
  import Icon from '../Icon.svelte';
  import { onMenuKeyDown, type MenuEntry } from './menu';

  let { items, onClose, label }: { items: MenuEntry[]; onClose: () => void; label: string } = $props();
</script>

<!-- No whitespace inside the button: an item's textContent is its label (tests and getContextMenuItems match it). -->
<!-- role="none" containers: the arrow keys are the menu's own (onMenuKeyDown), as in React. -->
<!-- React puts the label here too (parity, D33); the menu itself is named by the popover. -->
<!-- svelte-ignore a11y_no_static_element_interactions, a11y_role_supports_aria_props -->
<div role="none" onkeydown={onMenuKeyDown} aria-label={label} class="flex flex-col">
  <!-- Keyed by position too: an app may return two items with one id, which React renders (with a key warning). -->
  {#each items as item, i (`${i}:${item.id}`)}
    <div role="none">
      {#if item.separatorBefore}<div role="separator" class="my-1 h-px bg-dg-border"></div>{/if}
      <button
        type="button"
        role={item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
        aria-checked={item.checked}
        aria-disabled={item.disabled || undefined}
        disabled={item.disabled}
        onclick={() => {
          item.onSelect();
          onClose();
        }}
        class="flex w-full items-center gap-2 rounded-dg px-2 py-1.5 text-start hover:bg-dg-hover focus-visible:bg-dg-hover disabled:cursor-not-allowed disabled:opacity-40"
      ><span class="flex w-4 justify-center text-dg-muted">{#if item.icon}<Icon name={item.icon} />{/if}</span><span class="flex-1 whitespace-nowrap"
          >{item.label}</span
        >{#if item.shortcut}<kbd class="ms-4 font-dg text-xs text-dg-muted">{item.shortcut}</kbd>{/if}</button
      >
    </div>
  {/each}
</div>
