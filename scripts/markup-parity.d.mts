/** Types for scripts/markup-parity.mjs (imported by tests/unit/markupParity.test.ts). */
export interface FileMarkup {
  classes: string[];
  data: string[];
}
/** By source path under `src/`. */
export type Markup = Record<string, FileMarkup>;
export interface MarkupDifference {
  file: string;
  kind: 'classes' | 'data';
  reactOnly: string[];
  svelteOnly: string[];
}
export function stringLiterals(text: string): string[];
export function stemOf(path: string): string;
export const PORTED_FROM: Record<string, string>;
export function extractMarkup(files: { path: string; text: string }[]): Promise<Markup>;
export function groupByReactFile(svelte: Markup, react: Markup): Markup;
export function compareMarkup(react: Markup, svelte: Markup): MarkupDifference[];
export function classSelectors(classes: string[]): Promise<(string | null)[]>;
