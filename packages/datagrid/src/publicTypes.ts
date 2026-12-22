/**
 * Types that appear on the grid instance (`createDataGrid`) and the ref, exported so you can name them.
 */
export type { GridConfigApi, UpdateOptions } from './features/persistence/useGridConfig.svelte';
export type { ColumnNode } from './core/columnTree';
export type { ColumnInfo } from './core/columns';
export type { RowSelectionApi } from './features/selection/useRowSelection';
export type { TreeState } from './features/tree/useTreeData.svelte';
import type { ServerGroupsApi as ServerGroupsInternal } from './features/grouping/useServerGroups.svelte';
/** Server grouping state on the instance (`grid.serverGroups`). */
export type ServerGroupsApi<TData> = Omit<ServerGroupsInternal<TData>, 'tree'>;
export type { ServerNode } from './features/grouping/serverGroups';
export type { ViewsApi } from './features/persistence/views.svelte';
export type { InfiniteStatus, DataQuery } from './features/infinite/useInfiniteRows.svelte';
export type { MigrateFn } from './features/persistence/config';
