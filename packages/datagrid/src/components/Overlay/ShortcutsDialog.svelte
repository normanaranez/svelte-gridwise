<!--
  React's `ShortcutsDialog.tsx`: the "?" dialog listing every keyboard shortcut. Traps focus and restores it on close.
  It renders into the grid's portal element (`portal.ts`, D9).
-->
<script lang="ts">
  import { getFormatForDisplay } from '@tanstack/svelte-hotkeys';
  import type { Attachment } from 'svelte/attachments';
  import { useGridUi } from '../GridContext';
  import { portal } from '../Menu/portal';
  import { resolveHotkeys } from '../../features/hotkeys/useGridHotkeys';
  import Icon from '../Icon.svelte';
  import type { EditingInternal } from '../../features/editing/useCellEditing.svelte';
  import type { GridHotkeyAction } from '../../types';

  let { open, onClose }: { open: boolean; onClose: () => void } = $props();

  const ui = useGridUi();
  // The provider's platform and keyboard layout (must run during init).
  const format = getFormatForDisplay();
  const t = $derived(ui.grid.locale);

  const rows = $derived.by(() => {
    const labels = t.shortcutLabels;
    const bindings = resolveHotkeys(ui.props.hotkeys);
    const out: [string, string][] = [
      [labels.navigate ?? '', '↑ ↓ ← → · Home · End · PgUp · PgDn'],
      [labels.extend ?? '', `${format('Shift')} + ↑ ↓ ← →`],
      [labels.sortHeader ?? '', format('Enter')],
      [labels.multiSort ?? '', format('Shift+Enter')],
    ];
    const editable = (ui.grid.editing as EditingInternal<Record<string, unknown>>).hasEditableColumns;
    if (editable) {
      out.push([labels.edit ?? '', `${format('Enter')} · F2`], [labels.cancelEdit ?? '', format('Escape')], [labels.nextCell ?? '', format('Tab')]);
    }
    for (const [action, hotkey] of Object.entries(bindings)) {
      // Paste and clear only do something when a column is editable.
      if (!editable && (action === 'paste' || action === 'clearCells')) continue;
      if (action === 'fillDown' && !(editable && ui.props.fillHandle)) continue;
      if (hotkey) out.push([labels[action as GridHotkeyAction] ?? action, format(hotkey as Parameters<typeof format>[0])]);
    }
    return out;
  });

  let el = $state<HTMLDivElement | null>(null);
  const focusIn = () => el?.querySelector<HTMLElement>('button')?.focus();

  // React's effect: focus in on open, back to the opener on close. Focus now, so a key pressed straight away reaches
  // the dialog, and again next frame to win over the grid's own rAF cell focus. An effect, not the attachment below:
  // the portal attachment moves the overlay after the dialog's own attachments ran, which blurs what they focused.
  $effect(() => {
    if (!open || !el) return;
    const previous = document.activeElement as HTMLElement | null;
    focusIn();
    const frame = requestAnimationFrame(focusIn);
    return () => {
      cancelAnimationFrame(frame);
      previous?.focus();
    };
  });

  /**
   * React's key handler, as a native listener: Svelte's `onkeydown` is delegated to the root, after the grid's hotkeys
   * (attached to the grid root, an ancestor of the portal) have seen the key, and React's `stopPropagation` keeps them
   * from the grid's shortcuts.
   */
  const keys: Attachment<HTMLDivElement> = (node) => {
    const onkeydown = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') {
        e.preventDefault();
        focusIn();
      }
    };
    node.addEventListener('keydown', onkeydown);
    return () => node.removeEventListener('keydown', onkeydown);
  };
</script>

<!-- The overlay must be the only node of this block (portal.ts). -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
{#if open && ui.portal}<div {@attach portal(() => ui.portal)} class="fixed inset-0 z-50 flex items-center justify-center bg-dg-overlay" onmousedown={onClose}>
    <!-- React gives the dialog no tabindex: focus goes to its close button. -->
    <!-- svelte-ignore a11y_interactive_supports_focus -->
    <div
      bind:this={el}
      {@attach keys}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dg-shortcuts-title"
      class="max-h-[80vh] w-[28rem] max-w-[90vw] overflow-auto rounded-dg bg-dg-menu p-4 text-dg-text shadow-dg-menu"
      onmousedown={(e) => e.stopPropagation()}
    >
      <div class="mb-3 flex items-center justify-between">
        <h2 id="dg-shortcuts-title" class="text-base font-semibold">{t.shortcutsTitle}</h2>
        <button type="button" aria-label={t.close} onclick={onClose} class="rounded p-1 hover:bg-dg-hover"><Icon name="close" /></button>
      </div>
      <table class="w-full text-sm">
        <tbody>
          <!-- Unkeyed: React keys by label, but a locale may leave labels empty and Svelte throws on a duplicate key. -->
          {#each rows as [label, keys]}
            <tr class="border-b border-dg-border last:border-0">
              <td class="py-1.5 pe-4">{label}</td>
              <td class="py-1.5 text-end">
                <kbd class="rounded border border-dg-border bg-dg-header px-1.5 py-0.5 font-dg text-xs">{keys}</kbd>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>{/if}
