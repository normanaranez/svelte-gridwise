/**
 * Which rows of an API table get a "Soon" badge: the members named in the library's unfinished list (CLAUDE.md rule
 * 14), so a table can't present an unfinished prop as working. Read from the list itself, so a Step C group that
 * removes its names un-badges its rows with no docs change.
 */
import { COMING_SOON, type ComingSoonEntry } from '../../../../packages/datagrid/src/core/comingSoon';
import { api } from './api';

/** The interface a member's type names, if the API tables have one (`toolbarControls` → `ToolbarControls`). */
function interfaceOf(owner: string, member: string): string | undefined {
  const type = api[owner]?.members.find((m) => m.name === member)?.type;
  if (!type) return undefined;
  return Object.keys(api).find((name) => new RegExp(`\\b${name}\\b`).test(type));
}

/**
 * Members of `of` that are unfinished. A nested prop (`toolbarControls.shortcuts`) badges its last part on the table
 * of the interface that holds it; a path through a type with no table (`hotkeys.bindings.help`, a key of a Record)
 * badges nothing. `entries` is the list, or a test's.
 */
export function soonMembers(of: string, entries: readonly ComingSoonEntry[] = COMING_SOON): string[] {
  const names: string[] = [];
  for (const entry of entries) {
    if (entry.kind === 'ref') {
      if (of === 'DataGridRef') names.push(entry.name);
      continue;
    }
    if (entry.kind === 'meta') {
      if (of === 'GridColumnMeta') names.push(entry.name.slice('meta.'.length));
      continue;
    }
    const path = entry.name.split('.');
    let owner: string | undefined = 'DataGridProps';
    for (const [i, part] of path.entries()) {
      if (i === path.length - 1) {
        if (owner === of) names.push(part);
      } else {
        owner = interfaceOf(owner, part);
        if (!owner) break;
      }
    }
  }
  return names;
}
