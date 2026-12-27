// @vitest-environment node
// Svelte-only (FEATURE_PARITY §5.3, the Phase 7 audit's S2): the grid's markup uses React's Tailwind class strings,
// `dg-*` component classes and `data-*` attributes, file by file. React's are recorded per source file in
// scripts/react-markup.json, extracted from its source at the pinned commit by scripts/markup-parity.mjs, and kept
// true by `pnpm check:drift` (CI has no React checkout). This extracts the Svelte source the same way, files each
// Svelte file under the React file it ports (same path and name: `Foo.svelte`/`Foo.svelte.ts`/`Foo.ts` ↔ `Foo.tsx`/
// `Foo.ts`; or `PORTED_FROM` when one React file became several Svelte components) and compares each React file's
// *set* of tokens with its Svelte files'. So a token new to a component, or dropped from one while a sibling still
// uses it, fails; a token moved between elements of one component, reordered, or swapped for one the same component
// already uses is not caught (Phase 8).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PORTED_FROM,
  compareMarkup,
  extractMarkup,
  groupByReactFile,
  stringLiterals,
  type Markup,
  type MarkupDifference,
} from '../../../../scripts/markup-parity.mjs';

const repo = fileURLToPath(new URL('../../../../', import.meta.url));
const src = join(repo, 'packages/datagrid/src');
const recording = JSON.parse(readFileSync(join(repo, 'scripts/react-markup.json'), 'utf8')) as { react: string; files: Markup };
const drift = JSON.parse(readFileSync(join(repo, 'scripts/core-drift.json'), 'utf8')) as { react: string; markup?: string };

/**
 * Differences that are intended, each with its reason. A word here is not a class at all, or the difference is a
 * recorded decision. An entry that is no longer needed fails the test, so the list can't go stale.
 */
const allowed: { file: string; kind: 'classes' | 'data'; svelteOnly?: string[]; reactOnly?: string[]; reason: string }[] = [
  { file: 'components/Icon.svelte', kind: 'classes', svelteOnly: ['filter'], reason: '`Icon.svelte` names its icons (D25); "filter" is an icon name there, not a class' },
  { file: 'components/Header/HeaderCell.tsx', kind: 'classes', svelteOnly: ['filter'], reason: 'the filter button\'s icon name (D25), not a class' },
  { file: 'components/Header/FilterRow.tsx', kind: 'classes', svelteOnly: ['filter'], reason: 'the floating filter\'s icon name (`FloatingFilter.svelte`, D25), not a class' },
  { file: 'components/Sidebar/ColumnsSidebar.tsx', kind: 'classes', svelteOnly: ['filter'], reason: 'the Filters tab\'s icon name (D25), not a class' },
  {
    file: 'features/grouping/GroupPanel.tsx',
    kind: 'classes',
    svelteOnly: ['ring-2', 'ring-dg-accent'],
    reason: 'the ring on the group chip a dragged chip is over (`GroupChip.svelte`), where React slides the chips aside (D51)',
  },
  { file: 'features/i18n/locales/en.ts', kind: 'classes', reactOnly: ['collapse', 'filter', 'grid'], reason: 'words of the English strings, not classes; the file is in `@gridwise/core` now' },
  {
    file: 'components/Header/RenameInput.svelte',
    kind: 'classes',
    svelteOnly: ['w-full', 'min-w-0', 'cursor-text', 'rounded', 'border', 'border-dg-accent', 'bg-dg-bg', 'px-1', 'py-0.5', 'text-dg-text', 'outline-none', 'select-text', 'blur'],
    reason: 'React\'s `RenameInput.tsx` has the same classes, but is newer than the pinned commit; remove this when the pin moves (`blur` is an event name)',
  },
  {
    file: 'features/selection/SelectionSummary.svelte',
    kind: 'classes',
    svelteOnly: ['dg-selection-summary', 'flex', 'flex-wrap', 'gap-x-4', 'justify-end', 'px-2'],
    reason: 'React\'s `SelectionSummary.tsx` has the same classes, but is newer than the pinned commit; remove this when the pin moves',
  },
  {
    file: 'features/filter/ColumnFilter.tsx',
    kind: 'classes',
    svelteOnly: ['grid', 'gap-1', 'items-center'],
    reason: 'React\'s `ColumnFilter.tsx` has the same classes, but is newer than the pinned commit; remove this when the pin moves (`grid` is the name of the built-in filter function)',
  },
  { file: 'features/tree/treeData.ts', kind: 'classes', reactOnly: ['dg-tree'], reason: 'the tree column\'s id, not a class; the file is in `@gridwise/core` now' },
];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const sources = () => walk(src).map((full) => ({ path: relative(src, full).split('\\').join('/'), text: readFileSync(full, 'utf8') }));
let svelte: Markup;
beforeAll(async () => {
  svelte = groupByReactFile(await extractMarkup(sources()), recording.files);
});

const subtract = (diffs: MarkupDifference[]) =>
  diffs
    .map((d) => {
      const a = allowed.find((x) => x.file === d.file && x.kind === d.kind);
      return {
        ...d,
        reactOnly: d.reactOnly.filter((t) => !a?.reactOnly?.includes(t)),
        svelteOnly: d.svelteOnly.filter((t) => !a?.svelteOnly?.includes(t)),
      };
    })
    .filter((d) => d.reactOnly.length || d.svelteOnly.length);

describe('markup parity with React', () => {
  it('the recording is React\'s at the pinned commit', () => {
    expect(drift.markup).toBe('scripts/react-markup.json');
    expect(recording.react).toBe(drift.react);
    // It holds the vocabulary, not an empty shell: spot checks from React's Cell and DragColumn.
    expect(recording.files['components/Body/Cell.tsx']?.classes).toEqual(expect.arrayContaining(['dg-cell', 'dg-cell-content', 'border-dg-border']));
    expect(recording.files['features/rowDrag/DragColumn.tsx']?.data).toContain('data-dg-drag-handle');
  });

  it('every component file uses React\'s class tokens and data attributes', () => {
    expect(subtract(compareMarkup(recording.files, svelte))).toEqual([]);
  });

  it('a token dropped from one component fails even while a sibling in its folder still uses it', async () => {
    // `border-dg-border` is in Cell.svelte and in its sibling SkeletonRow.svelte, so a per-folder set still has it.
    const files = sources().map((f) =>
      f.path === 'components/Body/Cell.svelte' ? { ...f, text: f.text.replaceAll('border-dg-border', 'border-transparent') } : f,
    );
    expect(files.find((f) => f.path === 'components/Body/SkeletonRow.svelte')?.text).toContain('border-dg-border');
    const diffs = subtract(compareMarkup(recording.files, groupByReactFile(await extractMarkup(files), recording.files)));
    expect(diffs).toEqual([{ file: 'components/Body/Cell.tsx', kind: 'classes', reactOnly: ['border-dg-border'], svelteOnly: ['border-transparent'] }]);
  });

  it('a component split into several Svelte files is compared as one, and the split must stay true', async () => {
    // GroupRow.tsx became GroupRow.svelte + GroupCells.svelte: dropping a class from the split-out file fails too.
    const files = sources().map((f) =>
      f.path === 'features/grouping/GroupCells.svelte' ? { ...f, text: f.text.replaceAll('font-semibold', '') } : f,
    );
    const diffs = subtract(compareMarkup(recording.files, groupByReactFile(await extractMarkup(files), recording.files)));
    expect(diffs).toEqual([{ file: 'features/grouping/GroupRow.tsx', kind: 'classes', reactOnly: ['font-semibold'], svelteOnly: [] }]);
  });

  it('a Svelte file with markup and no React counterpart fails', async () => {
    const files = [...sources(), { path: 'features/extra/Extra.svelte', text: '<div class="flex"></div>' }];
    const diffs = subtract(compareMarkup(recording.files, groupByReactFile(await extractMarkup(files), recording.files)));
    expect(diffs).toEqual([{ file: 'features/extra/Extra.svelte', kind: 'classes', reactOnly: [], svelteOnly: ['flex'] }]);
  });

  it('every PORTED_FROM entry names a Svelte file with no React twin of its own and a recorded React file', () => {
    const svelteFiles = new Set(sources().map((f) => f.path));
    for (const [svelteFile, reactFile] of Object.entries(PORTED_FROM)) {
      expect(svelteFiles.has(svelteFile), svelteFile).toBe(true);
      expect(recording.files[reactFile], `${svelteFile} → ${reactFile}`).toBeDefined();
      const stem = svelteFile.replace(/\.svelte\.ts$|\.svelte$|\.ts$/, '');
      expect(Object.keys(recording.files).filter((r) => r.replace(/\.tsx?$/, '') === stem), svelteFile).toEqual([]);
    }
  });

  it('every allowed difference is still a difference', () => {
    const diffs = compareMarkup(recording.files, svelte);
    for (const a of allowed) {
      const d = diffs.find((x) => x.file === a.file && x.kind === a.kind);
      expect({ file: a.file, svelteOnly: a.svelteOnly ?? [], reactOnly: a.reactOnly ?? [] }).toEqual({
        file: a.file,
        svelteOnly: (a.svelteOnly ?? []).filter((t) => d?.svelteOnly.includes(t)),
        reactOnly: (a.reactOnly ?? []).filter((t) => d?.reactOnly.includes(t)),
      });
    }
  });
});

describe('the extraction', () => {
  it('reads quoted strings, template literals with their interpolations, and Svelte attribute expressions', () => {
    expect(stringLiterals('const a = "flex gap-1"; const b = `p-1 ${on ? \'ring-1\' : ""} m-1`;')).toEqual(
      expect.arrayContaining(['flex gap-1', 'p-1 ', '  m-1', 'ring-1']),
    );
    expect(stringLiterals('<div class="rounded {open ? \'bg-dg-hover\' : \'\'} border"></div>')).toEqual(
      expect.arrayContaining(['rounded   border', 'bg-dg-hover']),
    );
  });

  it('ignores comments and keeps only words Tailwind compiles or dg-* classes', async () => {
    const m = await extractMarkup([
      { path: 'a/B.svelte', text: '<!-- it is "hidden" -->\n<div data-dg-x class="dg-y flex notaclass"></div>\n// "block"' },
    ]);
    expect(m).toEqual({ 'a/B.svelte': { classes: ['dg-y', 'flex'], data: ['data-dg-x'] } });
  });
});
