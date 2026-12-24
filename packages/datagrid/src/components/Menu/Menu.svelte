<!--
  React's `Menu.tsx`: `Menu` (a `Popover` with `role="menu"`) and its `MenuList`. `MenuEntry.icon` is an icon name
  rather than a node (D25); the type and `onMenuKeyDown` live in `menu.ts`.
-->
<script lang="ts">
  import Popover from './Popover.svelte';
  import MenuList from './MenuList.svelte';
  import type { MenuEntry } from './menu';

  let {
    open,
    anchor,
    container,
    onClose,
    items,
    label,
    placement,
  }: {
    open: boolean;
    anchor: HTMLElement | null;
    container: HTMLElement | null;
    onClose: () => void;
    items: MenuEntry[];
    label: string;
    placement?: 'bottom-start' | 'bottom-end';
  } = $props();
</script>

<Popover {open} {anchor} {container} {onClose} role="menu" {label} {...placement ? { placement } : {}}>
  <MenuList {items} {onClose} {label} />
</Popover>
