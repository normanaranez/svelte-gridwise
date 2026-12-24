<!--
  React's `CellMenu.tsx`: the grid's right-click menu on a cell (`cellContextMenu`). It stays mounted with a nullable
  target (a portalled popover must be alone in its block, `portal.ts`) and builds its entries only while open.
-->
<script lang="ts" module>
  import type { GridColumnMeta } from '../../types';
  import type { ColumnFilterValue } from '../filter/filterFns';
  import { toDayKey, toText } from '../filter/filterFns';
  import { getFilterType } from '../filter/ColumnFilter.svelte';

  export interface CellMenuTarget {
    rowId: string;
    columnId: string;
    anchor: HTMLElement;
  }

  /** The equals filter for one cell value, in the shape of the column's filter. */
  function equalsFilter(value: unknown, meta: GridColumnMeta | undefined): ColumnFilterValue | undefined {
    const type = getFilterType(meta);
    if (type === 'set') return { kind: 'set', values: [toText(value)] };
    if (type === 'number') return typeof value === 'number' && Number.isFinite(value) ? { kind: 'number', op: 'equals', value } : undefined;
    if (type === 'date') {
      const day = toDayKey(value);
      return day ? { kind: 'date', op: 'on', value: day } : undefined;
    }
    return { kind: 'text', op: 'equals', value: toText(value) };
  }
</script>

<script lang="ts" generics="TData extends RowData">
  import { untrack } from 'svelte';
  import type { RowData } from '@tanstack/svelte-table';
  import type { ContextMenuItem } from '../../types';
  import { useGridUi } from '../../components/GridContext';
  import Menu from '../../components/Menu/Menu.svelte';
  import type { MenuEntry } from '../../components/Menu/menu';
  import { formatValue } from '../../core/format';
  import { isServerNode } from '../grouping/serverGroups';
  import { getCopyValue } from '../export/buildExportTable';
  import { toTsv, writeClipboard } from '../range/clipboard';

  let { target, onClose }: { target: CellMenuTarget | null; onClose: () => void } = $props();

  const ui = useGridUi<TData>();

  const built = $derived.by((): { items: MenuEntry[]; label: string } | null => {
    if (!target) return null;
    const { grid } = ui;
    const t = grid.locale;
    const anchor = target.anchor;
    const row = grid.table.getRow(target.rowId, true);
    const column = grid.table.getColumn(target.columnId);
    if (!row || !column) return null;
    const id = column.id;
    const meta = column.columnDef.meta;
    const value = row.getValue(id);
    const label = grid.getLabel(id);
    const isData = !grid.isGroupRow(row) && !isServerNode(row.original);
    // Inside a selected range, Copy takes the whole range; anywhere else, just this cell.
    const inRange = anchor.hasAttribute('data-range') && grid.table.getSelectedCellCount() > 1;
    const copy = (withHeaders: boolean) => {
      if (inRange) return void ui.copyRange(withHeaders);
      // A group row's cell shows a label and a count, not a column value: copy what it shows.
      const text = isData ? getCopyValue(value, row.original, meta) : (anchor.textContent ?? '');
      void writeClipboard(toTsv(withHeaders ? [[label], [text]] : [[text]]));
    };

    const items: MenuEntry[] = [
      { id: 'copy', label: t.copy, onSelect: () => copy(false) },
      { id: 'copyWithHeaders', label: t.copyWithHeaders, onSelect: () => copy(true) },
    ];
    const filter = isData && column.getCanFilter() && value !== null && value !== undefined && value !== '' ? equalsFilter(value, meta) : undefined;
    if (filter) {
      const shown = formatValue(value, row.original, meta, t.code);
      items.push({ id: 'filterByValue', label: t.filterByValue(shown), separatorBefore: true, onSelect: () => grid.actions.setColumnFilter(id, filter) });
    }
    if (meta?.pinnable !== false) {
      const side = grid.actions.getPinSide(id);
      items.push(
        { id: 'pinLeft', label: t.pinLeft, icon: 'pin', checked: side === 'left', separatorBefore: true, onSelect: () => grid.actions.pinColumn(id, 'left') },
        { id: 'pinRight', label: t.pinRight, checked: side === 'right', onSelect: () => grid.actions.pinColumn(id, 'right') },
        { id: 'unpin', label: t.unpin, disabled: !side, onSelect: () => grid.actions.pinColumn(id, false) },
      );
    }
    if (meta?.resizable !== false) {
      items.push({ id: 'autosize', label: t.autosizeColumn, icon: 'columns', separatorBefore: meta?.pinnable === false, onSelect: () => ui.autosize([id]) });
    }
    items.push(
      { id: 'exportCsv', label: t.exportCsv, icon: 'download', separatorBefore: true, onSelect: () => void ui.exportData({ format: 'csv' }) },
      { id: 'exportExcel', label: t.exportExcel, onSelect: () => void ui.exportData({ format: 'xlsx' }) },
    );

    const custom = ui.getContextMenuItems;
    // Untracked: an app callback that writes its own state would throw inside this `$derived` (headerMenuItems.ts).
    const shownItems = custom
      ? untrack(() => custom({
          kind: 'cell',
          columnId: id,
          row,
          value,
          defaultItems: items.map(
            (i): ContextMenuItem => ({
              id: i.id,
              label: i.label,
              onSelect: i.onSelect,
              ...(i.disabled ? { disabled: i.disabled } : {}),
              ...(i.separatorBefore ? { separatorBefore: i.separatorBefore } : {}),
            }),
          ),
        })).map((i) => ({ ...items.find((x) => x.id === i.id), ...i }))
      : items;
    return {
      items: shownItems,
      label: `${label}: ${isData ? formatValue(value, row.original, meta, t.code) : (anchor.textContent ?? '')}`,
    };
  });
</script>

<Menu open={!!built} anchor={target?.anchor ?? null} container={ui.portal} {onClose} items={built?.items ?? []} label={built?.label ?? ''} />
