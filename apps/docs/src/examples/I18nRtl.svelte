<script lang="ts">
  import { DataGrid, type GridLocale } from '@gridwise/svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { personColumns } from './columns';
  import { people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const data = people(300);

  // Override any string; `code` drives number and date formatting.
  const ar: Partial<GridLocale> = {
    code: 'ar-EG',
    searchPlaceholder: 'ابحث في كل الأعمدة…',
    noRows: 'لا توجد صفوف',
    export: 'تصدير',
    rowsCount: (shown, total) => `${shown.toLocaleString('ar-EG')} من ${total?.toLocaleString('ar-EG') ?? '؟'} صف`,
  };

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<!--
  In RTL, pinned-left columns sit on the right edge, arrow keys are mirrored,
  and resize handles flip sides.
-->
<DataGrid
  toolbarControls={allToolbarControls}
  sidebar={allSidebarTabs}
  columns={personColumns}
  {data}
  getRowId={(r) => r.id}
  height={420}
  dir="rtl"
  locale={ar}
  initialConfig={{ columnPinning: { left: ['firstName'], right: [] } }}
  colorMode={colorMode.current}
/>
