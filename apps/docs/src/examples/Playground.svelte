<script lang="ts">
  import { DataGrid, themes, type ThemeName } from '@gridwise/svelte';
  import CodeBlock from '#lib/CodeBlock.svelte';
  import { exampleColorMode } from '#lib/exampleColorMode.ts';
  import { groupedPersonColumns, personColumns } from './columns';
  import { fetchPeople, people } from './mockApi';
  import { allSidebarTabs, allToolbarControls } from './toolbar';

  const smallData = people(1000);

  interface Options {
    grouped: boolean;
    infinite: boolean;
    selection: 'none' | 'single' | 'multiple';
    checkboxSelection: boolean;
    cellSelection: boolean;
    floatingFilters: boolean;
    showToolbar: boolean;
    sidebar: boolean;
    theme: ThemeName;
    dir: 'ltr' | 'rtl';
  }

  type BooleanOption = { [K in keyof Options]: Options[K] extends boolean ? K : never }[keyof Options];

  // The toolbar's shortcuts button is left out of the generated code: the shortcuts dialog is coming soon.
  function toCode(o: Options): string {
    const props = [
      `columns={${o.grouped ? 'groupedColumns' : 'columns'}}`,
      o.infinite ? 'fetchPage={fetchPeople}' : 'data={rows}',
      'getRowId={(row) => row.id}',
      o.selection !== 'none' && `selectionMode="${o.selection}"`,
      o.checkboxSelection && 'checkboxSelection',
      o.cellSelection && 'cellSelection',
      o.floatingFilters && 'floatingFilters',
      !o.showToolbar && 'showToolbar={false}',
      o.showToolbar && 'toolbarControls={{ undoRedo: true, density: true, export: true }}',
      o.sidebar ? 'sidebar={{ columns: true, filters: true, views: true }}' : 'sidebar={{ enabled: false }}',
      o.theme !== 'default' && `theme={themes.${o.theme}}`,
      o.dir === 'rtl' && 'dir="rtl"',
    ].filter(Boolean);
    return `<DataGrid\n${props.map((p) => `  ${String(p)}`).join('\n')}\n/>`;
  }

  // Toggle props and copy the generated code.
  let o = $state<Options>({
    grouped: true,
    infinite: false,
    selection: 'multiple',
    checkboxSelection: true,
    cellSelection: true,
    floatingFilters: false,
    showToolbar: true,
    sidebar: true,
    theme: 'default',
    dir: 'ltr',
  });
  const code = $derived(toCode(o));
  const toggles: [BooleanOption, string][] = [
    ['grouped', 'Grouped columns'],
    ['infinite', 'Infinite (server)'],
    ['checkboxSelection', 'Checkboxes'],
    ['cellSelection', 'Cell ranges'],
    ['floatingFilters', 'Floating filters'],
    ['showToolbar', 'Toolbar'],
    ['sidebar', 'Sidebar'],
  ];

  // The docs site's light/dark mode.
  const colorMode = exampleColorMode();
</script>

<div class="grid gap-4">
  <fieldset class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
    <legend class="sr-only">Options</legend>
    {#each toggles as [key, label] (key)}
      <label class="flex items-center gap-1.5">
        <input type="checkbox" bind:checked={o[key]} />
        {label}
      </label>
    {/each}
    <label class="flex items-center gap-1.5">
      Selection
      <select class="rounded border px-1 dark:bg-zinc-900" bind:value={o.selection}>
        <option>none</option>
        <option>single</option>
        <option>multiple</option>
      </select>
    </label>
    <label class="flex items-center gap-1.5">
      Theme
      <select class="rounded border px-1 dark:bg-zinc-900" bind:value={o.theme}>
        {#each Object.keys(themes) as t (t)}
          <option>{t}</option>
        {/each}
      </select>
    </label>
    <label class="flex items-center gap-1.5">
      <input type="checkbox" checked={o.dir === 'rtl'} onchange={(e) => (o.dir = e.currentTarget.checked ? 'rtl' : 'ltr')} />
      RTL
    </label>
  </fieldset>
  <!-- A new data mode, column set or checkbox column starts a new grid, as React's `key` does. -->
  {#key `${o.infinite}-${o.grouped}-${o.checkboxSelection}`}
    <DataGrid
      toolbarControls={allToolbarControls}
      columns={o.grouped ? groupedPersonColumns : personColumns}
      {...o.infinite ? { fetchPage: fetchPeople } : { data: smallData }}
      getRowId={(r) => r.id}
      height={440}
      selectionMode={o.selection}
      checkboxSelection={o.checkboxSelection}
      cellSelection={o.cellSelection}
      floatingFilters={o.floatingFilters}
      showToolbar={o.showToolbar}
      sidebar={{ ...allSidebarTabs, enabled: o.sidebar }}
      theme={themes[o.theme]}
      dir={o.dir}
      colorMode={colorMode.current}
    />
  {/key}
  <CodeBlock {code} lang="svelte" />
</div>
