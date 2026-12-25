// @vitest-environment node
// Svelte-only (FEATURE_PARITY §5.3, the Phase 7 audit's S2): the grid's markup uses React's Tailwind class strings,
// `dg-*` component classes and `data-*` attributes, folder by folder. React's are recorded in
// scripts/react-markup.json, extracted from its source at the pinned commit by scripts/markup-parity.mjs, and kept
// true by `pnpm check:drift` (CI has no React checkout). This extracts the Svelte source the same way and compares.
// It compares each folder's *set* of tokens, not each element's class string: it catches a token new to a folder or the
// last use of one disappearing, but not a token moved between elements of one folder, reordered, or swapped for one the
// folder already uses (Phase 7 review).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareMarkup, extractMarkup, stringLiterals, type Markup, type MarkupDifference } from '../../../../scripts/markup-parity.mjs';

const repo = fileURLToPath(new URL('../../../../', import.meta.url));
const src = join(repo, 'packages/datagrid/src');
const recording = JSON.parse(readFileSync(join(repo, 'scripts/react-markup.json'), 'utf8')) as { react: string; folders: Markup };
const drift = JSON.parse(readFileSync(join(repo, 'scripts/core-drift.json'), 'utf8')) as { react: string; markup?: string };

/**
 * Differences that are intended, each with its reason. A word here is not a class at all, or the difference is a
 * recorded decision. An entry that is no longer needed fails the test, so the list can't go stale.
 */
const allowed: { folder: string; kind: 'classes' | 'data'; svelteOnly?: string[]; reactOnly?: string[]; reason: string }[] = [
  { folder: 'components', kind: 'classes', svelteOnly: ['filter'], reason: '`Icon.svelte` names its icons (D25); "filter" is an icon name there, not a class' },
  { folder: 'components/Sidebar', kind: 'classes', svelteOnly: ['filter'], reason: 'the Filters tab\'s icon name (D25), not a class' },
  {
    folder: 'features/grouping',
    kind: 'classes',
    svelteOnly: ['ring-2', 'ring-dg-accent'],
    reason: 'the ring on the group chip a dragged chip is over, where React slides the chips aside (D51)',
  },
];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

let svelte: Markup;
beforeAll(async () => {
  svelte = await extractMarkup(walk(src).map((full) => ({ path: relative(src, full).split('\\').join('/'), text: readFileSync(full, 'utf8') })));
});

const subtract = (diffs: MarkupDifference[]) =>
  diffs
    .map((d) => {
      const a = allowed.find((x) => x.folder === d.folder && x.kind === d.kind);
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
    expect(recording.folders['components/Body']?.classes).toEqual(expect.arrayContaining(['dg-cell', 'dg-cell-content', 'border-dg-border']));
    expect(recording.folders['features/rowDrag']?.data).toContain('data-dg-drag-handle');
  });

  it('every folder uses React\'s class tokens and data attributes', () => {
    expect(subtract(compareMarkup(recording.folders, svelte))).toEqual([]);
  });

  it('every allowed difference is still a difference', () => {
    const diffs = compareMarkup(recording.folders, svelte);
    for (const a of allowed) {
      const d = diffs.find((x) => x.folder === a.folder && x.kind === a.kind);
      expect({ folder: a.folder, svelteOnly: a.svelteOnly ?? [], reactOnly: a.reactOnly ?? [] }).toEqual({
        folder: a.folder,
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
    expect(m).toEqual({ a: { classes: ['dg-y', 'flex'], data: ['data-dg-x'] } });
  });
});
