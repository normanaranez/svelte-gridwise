/**
 * The grid's markup vocabulary, file by file: every class token (Tailwind utilities and the `dg-*` component
 * classes) and every `data-*` attribute name the library's source uses. React's, extracted from its source at the
 * pinned commit, is recorded in scripts/react-markup.json (CI has no React checkout); `tests/unit/markupParity.test.ts`
 * extracts the Svelte source's the same way and compares, and `pnpm check:drift` re-extracts React's to keep the
 * recording true (`--write` rewrites it).
 *
 * Extraction, the same for both sides:
 * - comments are dropped (prose would pass for classes: "hidden");
 * - class candidates are the whitespace-separated words of every string literal: quoted strings, the static parts of
 *   template literals (their `${…}` parts are lexed as code), and a Svelte attribute value's text around its `{…}`
 *   expressions (which are lexed as code too);
 * - a word is a class when Tailwind compiles it against the library's stylesheet, or when it looks like a `dg-*`
 *   component class;
 * - `data-*` names are matched anywhere in the code (markup, selectors, `closest(...)`).
 * Files are paths under `src/`; files ending in `.css` are left out (the stylesheet itself is a copied file under the
 * drift check), and so are files with no tokens.
 *
 * Comparing: each Svelte file is filed under the React file it ports, the one with the same path and name
 * (`Foo.svelte`, `Foo.svelte.ts` or `Foo.ts` ↔ `Foo.tsx` or `Foo.ts`), or the one `PORTED_FROM` names when a React file
 * holding several components became several Svelte files (a Svelte file is one component). Each React file's token
 * sets are then compared with the union of its Svelte files', so a token dropped from one component while a sibling
 * still uses it is caught (Phase 8; it was compared per folder before).
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = join(repo, 'packages', 'datagrid');

let designSystem;
/** Tailwind's design system for the library's stylesheet (its `@theme` makes `bg-dg-header` a class). */
async function loadDesignSystem() {
  if (designSystem) return designSystem;
  const require = createRequire(join(pkg, 'package.json'));
  const tailwind = await import(require.resolve('tailwindcss'));
  const { __unstable__loadDesignSystem } = tailwind.default ?? tailwind;
  const stylesheet = join(pkg, 'src', 'styles.css');
  designSystem = await __unstable__loadDesignSystem(readFileSync(stylesheet, 'utf8'), {
    base: dirname(stylesheet),
    loadStylesheet: async (id) => {
      const path = require.resolve(id);
      return { path, base: dirname(path), content: readFileSync(path, 'utf8') };
    },
  });
  return designSystem;
}

function stripComments(text) {
  // `//` after a colon or backslash is a URL or an escape, not a comment.
  return text
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:\\])\/\/.*$/gm, '$1');
}

/** The text of every string literal in `text`. Single quotes end at the line's end, so an apostrophe spoils one line. */
export function stringLiterals(text) {
  const out = [];
  let i = 0;
  const literal = (value) => {
    // A Svelte attribute value interpolates `{expression}`s: lex them as code, keep the rest.
    out.push(value.replace(/\{[^{}]*\}/g, ' '));
    for (const m of value.matchAll(/\{([^{}]*)\}/g)) out.push(...stringLiterals(m[1]));
  };
  const template = () => {
    let part = '';
    while (i < text.length) {
      const c = text[i];
      if (c === '\\') {
        part += text.slice(i, i + 2);
        i += 2;
      } else if (c === '`') {
        i++;
        break;
      } else if (c === '$' && text[i + 1] === '{') {
        out.push(part);
        part = ' ';
        i += 2;
        code(true);
      } else {
        part += c;
        i++;
      }
    }
    out.push(part);
  };
  const code = (inBraces) => {
    let depth = 0;
    while (i < text.length) {
      const c = text[i];
      if (inBraces && c === '{') depth++;
      if (inBraces && c === '}') {
        if (depth === 0) {
          i++;
          return;
        }
        depth--;
      }
      if (c === '`') {
        i++;
        template();
        continue;
      }
      if (c === '"' || c === "'") {
        const rest = text.slice(i + 1);
        const end = rest.search(c === '"' ? /(?<!\\)"/ : /(?<!\\)'|\n/);
        if (end !== -1 && rest[end] === c) {
          literal(rest.slice(0, end));
          i += end + 2;
          continue;
        }
      }
      i++;
    }
  };
  code(false);
  return out;
}

/** A source path without its extension: `Foo.svelte`, `Foo.svelte.ts`, `Foo.tsx` and `Foo.ts` share `Foo`. */
export function stemOf(path) {
  return path.replace(/\.svelte\.ts$|\.svelte$|\.tsx$|\.ts$/, '');
}

/**
 * Svelte files split out of a React file that holds several components (or a hook file that renders), by path under
 * `src/`: each is compared together with the React file it came from.
 */
export const PORTED_FROM = {
  'components/Body/SkeletonRow.svelte': 'components/Body/Row.tsx',
  'components/Header/FloatingFilter.svelte': 'components/Header/FilterRow.tsx',
  'components/Header/PlaceholderHeaderCell.svelte': 'components/Header/HeaderCell.tsx',
  'components/Header/headerMenuItems.ts': 'components/Header/HeaderMenu.tsx',
  'components/Menu/MenuList.svelte': 'components/Menu/Menu.tsx',
  'components/Overlay/Center.svelte': 'components/Overlay/Overlays.tsx',
  'components/Overlay/Empty.svelte': 'components/Overlay/Overlays.tsx',
  'components/Overlay/ErrorState.svelte': 'components/Overlay/Overlays.tsx',
  'components/Sidebar/SidebarTreeItem.svelte': 'components/Sidebar/SidebarTree.tsx',
  'components/Sidebar/SidebarTreeLevel.svelte': 'components/Sidebar/SidebarTree.tsx',
  'features/detail/DetailHeader.svelte': 'features/detail/useMasterDetail.tsx',
  'features/detail/ExpandToggle.svelte': 'features/detail/useMasterDetail.tsx',
  'features/grouping/GroupCells.svelte': 'features/grouping/GroupRow.tsx',
  'features/grouping/GroupChip.svelte': 'features/grouping/GroupPanel.tsx',
  'features/rowDrag/DragHandle.svelte': 'features/rowDrag/DragColumn.tsx',
  'features/rowDrag/DragHeader.svelte': 'features/rowDrag/DragColumn.tsx',
  'features/selection/Checkbox.svelte': 'features/selection/SelectionColumn.tsx',
  'features/tree/TreeCell.svelte': 'features/tree/treeColumns.tsx',
};

/**
 * `files`: `{ path, text }` with paths relative to `src/`. Returns `{ [path]: { classes, data } }`, both sorted, for
 * every file that has a token.
 */
export async function extractMarkup(files) {
  const ds = await loadDesignSystem();
  const byFile = new Map();
  for (const { path, text } of files) {
    if (path.endsWith('.css')) continue;
    const words = new Set();
    const data = new Set();
    const code = stripComments(text);
    for (const s of stringLiterals(code)) for (const w of s.split(/\s+/)) if (w) words.add(w);
    for (const m of code.matchAll(/\bdata-[a-z][a-z0-9-]*/g)) data.add(m[0]);
    byFile.set(path, { words, data });
  }
  const result = {};
  for (const path of [...byFile.keys()].sort()) {
    const { words, data } = byFile.get(path);
    const list = [...words];
    const css = list.length ? ds.candidatesToCss(list) : [];
    const classes = list.filter((w, i) => css[i] || /^dg-[a-z][a-z-]*$/.test(w));
    if (classes.length || data.size) result[path] = { classes: classes.sort(), data: [...data].sort() };
  }
  return result;
}

/**
 * Files the Svelte markup under the React files it ports (see the header): `{ [react path]: { classes, data } }`, the
 * union of its Svelte files' tokens. A Svelte file with no React counterpart keeps its own path.
 */
export function groupByReactFile(svelte, react) {
  const reactByStem = new Map(Object.keys(react).map((path) => [stemOf(path), path]));
  const grouped = new Map();
  for (const [path, markup] of Object.entries(svelte)) {
    const target = PORTED_FROM[path] ?? reactByStem.get(stemOf(path)) ?? path;
    if (!grouped.has(target)) grouped.set(target, { classes: new Set(), data: new Set() });
    const entry = grouped.get(target);
    for (const c of markup.classes) entry.classes.add(c);
    for (const d of markup.data) entry.data.add(d);
  }
  const result = {};
  for (const path of [...grouped.keys()].sort()) {
    const { classes, data } = grouped.get(path);
    result[path] = { classes: [...classes].sort(), data: [...data].sort() };
  }
  return result;
}

/** File-by-file differences: `[{ file, kind, reactOnly, svelteOnly }]`, empty when the two match. */
export function compareMarkup(react, svelte) {
  const out = [];
  for (const file of [...new Set([...Object.keys(react), ...Object.keys(svelte)])].sort()) {
    for (const kind of ['classes', 'data']) {
      const r = new Set(react[file]?.[kind] ?? []);
      const s = new Set(svelte[file]?.[kind] ?? []);
      const reactOnly = [...r].filter((x) => !s.has(x));
      const svelteOnly = [...s].filter((x) => !r.has(x));
      if (reactOnly.length || svelteOnly.length) out.push({ file, kind, reactOnly, svelteOnly });
    }
  }
  return out;
}

/** The escaped class selector Tailwind writes for each class (`w-3/4` → `.w-3\\/4`), `null` when it isn't a class. */
export async function classSelectors(classes) {
  const ds = await loadDesignSystem();
  return ds.candidatesToCss(classes).map((css, i) => {
    if (!css) return null;
    for (const m of css.matchAll(/\.((?:\\.|[\w-])+)/g)) if (m[1].replace(/\\(.)/g, '$1') === classes[i]) return m[0];
    return null;
  });
}
