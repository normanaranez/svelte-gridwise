/**
 * Extracts the public interfaces (members, types, optionality and JSDoc) from the library's source so the docs' props
 * tables can't drift from the code (React's and Vue's generate-api.ts). TypeScript 7 has no JS API, so this uses
 * TypeScript 5's (`typescript5`, as React does). Node runs this file directly (type stripping), so it uses only
 * erasable TypeScript syntax.
 *
 *   pnpm --filter docs api   →  src/generated/api.json (committed; tests/generateApi.test.ts checks it is current)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript5';

export interface ApiMember {
  name: string;
  type: string;
  optional: boolean;
  description: string;
  defaultValue?: string;
  /** The `@deprecated` note (may be empty); absent when the member isn't deprecated. */
  deprecated?: string;
}
export type Api = Record<string, { description: string; members: ApiMember[] }>;

const here = dirname(fileURLToPath(import.meta.url));
const libSrc = resolve(here, '../../../packages/datagrid/src');
// React's list; the grid logic lives in a runes module here (useDataGrid.svelte.ts).
// Shared logic lives in @gridwise/core; its published declarations keep the JSDoc.
const coreTypes = resolve(here, '../../../packages/datagrid/node_modules/@gridwise/core/dist/types');
const files = [
  resolve(libSrc, 'types.ts'),
  resolve(coreTypes, 'theme/tokens.d.ts'),
  resolve(libSrc, 'core/useDataGrid.svelte.ts'),
  resolve(coreTypes, 'features/i18n/locales/en.d.ts'),
  resolve(coreTypes, 'features/filter/filterFns.d.ts'),
];

const print = (node: ts.Node, sf: ts.SourceFile) => node.getText(sf).replace(/\s+/g, ' ');

/** Every exported interface of the listed files, in file then source order (deterministic). */
export function generateApi(): Api {
  const program = ts.createProgram(files, {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    strict: true,
    skipLibCheck: true,
    // Only syntax and JSDoc are read; nothing is emitted or type-checked.
    noEmit: true,
  });
  const checker = program.getTypeChecker();
  const out: Api = {};

  for (const file of files) {
    const sf = program.getSourceFile(file);
    if (!sf) throw new Error(`generate-api: cannot read ${file}`);
    ts.forEachChild(sf, (node) => {
      if (!ts.isInterfaceDeclaration(node) || !node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) return;
      const symbol = checker.getSymbolAtLocation(node.name);
      const description = symbol ? ts.displayPartsToString(symbol.getDocumentationComment(checker)) : '';
      // An interface also lists what it inherits (a number filter is a number condition with a kind).
      const members: ApiMember[] = (node.heritageClauses ?? []).flatMap((c) => c.types.flatMap((t) => out[t.expression.getText(sf)]?.members ?? []));
      for (const m of node.members) {
        if (!ts.isPropertySignature(m) && !ts.isMethodSignature(m)) continue;
        const name = m.name.getText(sf).replace(/^'|'$/g, '');
        const msym = checker.getSymbolAtLocation(m.name);
        const doc = msym ? ts.displayPartsToString(msym.getDocumentationComment(checker)) : '';
        const tags = msym?.getJsDocTags(checker) ?? [];
        const defaultTag = tags.find((t) => t.name === 'default');
        const deprecatedTag = tags.find((t) => t.name === 'deprecated');
        const type = ts.isPropertySignature(m)
          ? m.type
            ? print(m.type, sf)
            : 'unknown'
          : `(${m.parameters.map((p) => print(p, sf)).join(', ')}) => ${m.type ? print(m.type, sf) : 'void'}`;
        members.push({
          name,
          type,
          optional: !!m.questionToken,
          description: doc,
          ...(defaultTag?.text ? { defaultValue: ts.displayPartsToString(defaultTag.text) } : {}),
          ...(deprecatedTag ? { deprecated: ts.displayPartsToString(deprecatedTag.text).replace(/\s+/g, ' ').trim() } : {}),
        });
      }
      out[node.name.text] = { description, members };
    });
  }
  return out;
}

/** The file's exact text, so the test can compare it with the committed one. */
export const renderApi = (api: Api): string => `${JSON.stringify(api, null, 2)}\n`;

if (import.meta.main) {
  const api = generateApi();
  const target = resolve(here, '../src/generated/api.json');
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, renderApi(api));
  console.log(`Wrote ${Object.keys(api).length} interfaces to src/generated/api.json`);
}
