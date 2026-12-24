// Compile-time pin: every function DataGrid.svelte exports (used through `bind:this`) has its `DataGridRef` member's
// exact type. The exports are function declarations (svelte2tsx bug, DECISIONS D29), so nothing else ties them.
import type DataGrid from '../../src/DataGrid.svelte';
import type { DataGridRef } from '../../src';

interface Item {
  id: string;
}
type Exports = ReturnType<typeof DataGrid<Item>>;
type Ref = DataGridRef<Item>;

test('the bind:this exports match DataGridRef', () => {
  expectTypeOf<Exports['getConfig']>().toEqualTypeOf<Ref['getConfig']>();
  expectTypeOf<Exports['setConfig']>().toEqualTypeOf<Ref['setConfig']>();
  expectTypeOf<Exports['resetConfig']>().toEqualTypeOf<Ref['resetConfig']>();
  expectTypeOf<Exports['exportConfig']>().toEqualTypeOf<Ref['exportConfig']>();
  expectTypeOf<Exports['importConfig']>().toEqualTypeOf<Ref['importConfig']>();
  expectTypeOf<Exports['undo']>().toEqualTypeOf<Ref['undo']>();
  expectTypeOf<Exports['redo']>().toEqualTypeOf<Ref['redo']>();
  expectTypeOf<Exports['canUndo']>().toEqualTypeOf<Ref['canUndo']>();
  expectTypeOf<Exports['canRedo']>().toEqualTypeOf<Ref['canRedo']>();
  expectTypeOf<Exports['getSelectedRows']>().toEqualTypeOf<Ref['getSelectedRows']>();
  expectTypeOf<Exports['getSelectionState']>().toEqualTypeOf<Ref['getSelectionState']>();
  expectTypeOf<Exports['clearSelection']>().toEqualTypeOf<Ref['clearSelection']>();
  expectTypeOf<Exports['setSearch']>().toEqualTypeOf<Ref['setSearch']>();
  expectTypeOf<Exports['autosizeColumns']>().toEqualTypeOf<Ref['autosizeColumns']>();
  expectTypeOf<Exports['sizeColumnsToFit']>().toEqualTypeOf<Ref['sizeColumnsToFit']>();
  expectTypeOf<Exports['scrollToRow']>().toEqualTypeOf<Ref['scrollToRow']>();
  expectTypeOf<Exports['setPagination']>().toEqualTypeOf<Ref['setPagination']>();
  expectTypeOf<Exports['refresh']>().toEqualTypeOf<Ref['refresh']>();
  expectTypeOf<Exports['focus']>().toEqualTypeOf<Ref['focus']>();
  // A stub that warns until the shortcuts dialog lands (src/core/comingSoon.ts).
  expectTypeOf<Exports['openShortcuts']>().toEqualTypeOf<Ref['openShortcuts']>();
  expectTypeOf<Exports['selectAll']>().toEqualTypeOf<Ref['selectAll']>();
  expectTypeOf<Exports['copySelection']>().toEqualTypeOf<Ref['copySelection']>();
  expectTypeOf<Exports['openSidebar']>().toEqualTypeOf<Ref['openSidebar']>();
  expectTypeOf<Exports['closeSidebar']>().toEqualTypeOf<Ref['closeSidebar']>();
  expectTypeOf<Exports['exportData']>().toEqualTypeOf<Ref['exportData']>();
  expectTypeOf<Exports['expandAll']>().toEqualTypeOf<Ref['expandAll']>();
  expectTypeOf<Exports['collapseAll']>().toEqualTypeOf<Ref['collapseAll']>();
  expectTypeOf<Exports['startEditing']>().toEqualTypeOf<Ref['startEditing']>();
  expectTypeOf<Exports['setDetailExpanded']>().toEqualTypeOf<Ref['setDetailExpanded']>();
  expectTypeOf<Exports['stopEditing']>().toEqualTypeOf<Ref['stopEditing']>();
  // The component's exports type drops ViewsApi's `readonly` markers, so equality fails; each must still fit the other.
  expectTypeOf<Exports['views']>().toExtend<Ref['views']>();
  expectTypeOf<Ref['views']>().toExtend<Exports['views']>();
});
