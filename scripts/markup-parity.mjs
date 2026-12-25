/**
 * The grid's markup vocabulary, folder by folder: every class token (Tailwind utilities and the `dg-*` component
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
 * Folders are paths under `src/` (`.` for files at its top); files ending in `.css` are left out (the stylesheet itself
 * is a copied file under the drift check).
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

/** The folder a source path belongs to: its directory under `src/`, `.` at the top. */
export function folderOf(path) {
  const parts = path.split('/');
  return parts.length > 1 ? parts.slice(0, -1).join('/') : '.';
}

/**
 * `files`: `{ path, text }` with paths relative to `src/`. Returns `{ [folder]: { classes, data } }`, both sorted.
 */
export async function extractMarkup(files) {
  const ds = await loadDesignSystem();
  const byFolder = new Map();
  for (const { path, text } of files) {
    if (path.endsWith('.css')) continue;
    const folder = folderOf(path);
    if (!byFolder.has(folder)) byFolder.set(folder, { words: new Set(), data: new Set() });
    const entry = byFolder.get(folder);
    const code = stripComments(text);
    for (const s of stringLiterals(code)) for (const w of s.split(/\s+/)) if (w) entry.words.add(w);
    for (const m of code.matchAll(/\bdata-[a-z][a-z0-9-]*/g)) entry.data.add(m[0]);
  }
  const result = {};
  for (const folder of [...byFolder.keys()].sort()) {
    const { words, data } = byFolder.get(folder);
    const list = [...words];
    const css = ds.candidatesToCss(list);
    const classes = list.filter((w, i) => css[i] || /^dg-[a-z][a-z-]*$/.test(w));
    result[folder] = { classes: classes.sort(), data: [...data].sort() };
  }
  return result;
}

/** Folder-by-folder differences: `[{ folder, kind, reactOnly, svelteOnly }]`, empty when the two match. */
export function compareMarkup(react, svelte) {
  const out = [];
  for (const folder of [...new Set([...Object.keys(react), ...Object.keys(svelte)])].sort()) {
    for (const kind of ['classes', 'data']) {
      const r = new Set(react[folder]?.[kind] ?? []);
      const s = new Set(svelte[folder]?.[kind] ?? []);
      const reactOnly = [...r].filter((x) => !s.has(x));
      const svelteOnly = [...s].filter((x) => !r.has(x));
      if (reactOnly.length || svelteOnly.length) out.push({ folder, kind, reactOnly, svelteOnly });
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
