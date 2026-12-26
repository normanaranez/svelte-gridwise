// The one list of public names (typed in `types.ts`) whose features aren't finished yet (D18, CLAUDE.md rule 14).
// Using one warns once in development and changes nothing. A feature group removes its names when it lands; the docs
// site's `featureStatus.ts` and the "Features still coming" list on its Versioning page are checked against this list,
// and the README (the npm page, React's headings only) must name none of it (D54).
import type { RowData } from '@tanstack/svelte-table';
import type { DataGridProps, DataGridRef, GridColumnMeta } from '../types';
import { warnOnce } from '@gridwise/core';

type Props = DataGridProps<RowData>;

export type ComingSoonEntry =
  /** A prop, or a field inside one (`toolbarControls.shortcuts`); `used` says whether an app turned it on. */
  | { kind: 'prop'; name: `${keyof Props & string}${'' | `.${string}`}`; used: (props: Props) => boolean }
  /** A column meta field (`meta.x`), used when any column sets it. */
  | { kind: 'meta'; name: `meta.${keyof GridColumnMeta & string}` }
  /** A ref method: exported by `DataGrid.svelte` as a stub that only warns. */
  | { kind: 'ref'; name: keyof DataGridRef<RowData> & string };

// Empty since the keyboard shortcuts dialog landed (Step C, group 16). The mechanism stays for the next unfinished
// name; its tests run on injected entries.
export const COMING_SOON: readonly ComingSoonEntry[] = [];

export function comingSoonMessage(name: string): string {
  return `[svelte-gridwise] "${name}" is coming soon and has no effect yet.`;
}

export function warnComingSoon(name: string): void {
  warnOnce(comingSoonMessage(name));
}

/** Every column's meta, group columns' children and `defaultColumn` included. */
function columnMetas(props: Props): GridColumnMeta[] {
  const metas: GridColumnMeta[] = [];
  const walk = (cols: ReadonlyArray<{ meta?: GridColumnMeta; columns?: unknown }> | undefined) => {
    for (const col of cols ?? []) {
      if (col.meta) metas.push(col.meta);
      if (Array.isArray(col.columns)) walk(col.columns);
    }
  };
  walk(props.columns as ReadonlyArray<{ meta?: GridColumnMeta; columns?: unknown }>);
  if (props.defaultColumn?.meta) metas.push(props.defaultColumn.meta);
  return metas;
}

/** Warns for each unfinished prop and column meta field the grid's props use (`entries`: the list, or a test's). */
export function warnComingSoonProps(props: Props, entries: readonly ComingSoonEntry[] = COMING_SOON): void {
  for (const entry of entries) if (entry.kind === 'prop' && entry.used(props)) warnComingSoon(entry.name);
  // Columns are walked only while a meta field is unfinished.
  const metaEntries = entries.filter((e) => e.kind === 'meta');
  if (metaEntries.length === 0) return;
  const metas = columnMetas(props);
  for (const entry of metaEntries) {
    const field = entry.name.slice('meta.'.length) as keyof GridColumnMeta;
    if (metas.some((m) => m[field] !== undefined)) warnComingSoon(entry.name);
  }
}
