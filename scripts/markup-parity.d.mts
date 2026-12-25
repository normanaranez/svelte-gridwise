/** Types for scripts/markup-parity.mjs (imported by tests/unit/markupParity.test.ts). */
export interface FolderMarkup {
  classes: string[];
  data: string[];
}
export type Markup = Record<string, FolderMarkup>;
export interface MarkupDifference {
  folder: string;
  kind: 'classes' | 'data';
  reactOnly: string[];
  svelteOnly: string[];
}
export function stringLiterals(text: string): string[];
export function folderOf(path: string): string;
export function extractMarkup(files: { path: string; text: string }[]): Promise<Markup>;
export function compareMarkup(react: Markup, svelte: Markup): MarkupDifference[];
export function classSelectors(classes: string[]): Promise<(string | null)[]>;
