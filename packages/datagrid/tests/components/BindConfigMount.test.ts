// Svelte-only (Q1): how `config` behaves when an app mounts the grid with `mount()` instead of markup. A component
// can't tell how its props arrive, so this pins what Svelte does (svelte/src/internal/client/reactivity/props.js):
// a `$state` props object gives every `$bindable` prop a setter, so it behaves as `bind:config`; a plain props object
// has none, so `config` stays React's controlled `config` (a change shows only once the app passes it back).
import { fireEvent, screen } from '@testing-library/svelte';
import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type GridConfig } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';
import { stateProps } from './fixtures/stateProps.svelte';

const header = (name: string) => screen.getAllByRole('columnheader').find((h) => h.textContent?.trim().startsWith(name))!;

let mounted: Record<string, unknown> | undefined;
afterEach(() => {
  if (mounted) unmount(mounted);
  mounted = undefined;
  document.body.innerHTML = '';
});

/** The whole layout an uncontrolled grid of the fixture starts with. */
function defaultLayout(): GridConfig {
  const target = document.body.appendChild(document.createElement('div'));
  const app = mount(DataGrid<Person>, { target, props: { columns: flatColumns, data: makePeople(5), getRowId: (r: Person) => r.id } });
  flushSync();
  const config = app.getConfig();
  unmount(app);
  target.remove();
  return config;
}

function mountGrid(props: Record<string, unknown>) {
  const target = document.body.appendChild(document.createElement('div'));
  mounted = mount(DataGrid<Person>, { target, props: props as never });
  flushSync();
}

describe('config with mount()', () => {
  it('a $state props object binds config: a change the app never applies is shown and written to the props', async () => {
    const base = defaultLayout();
    const onConfigChange = vi.fn();
    const props = stateProps({
      columns: flatColumns,
      data: makePeople(5),
      getRowId: (r: Person) => r.id,
      config: base as GridConfig | undefined,
      onConfigChange,
    });
    mountGrid(props);
    await fireEvent.click(header('Age'));
    flushSync();
    expect(onConfigChange).toHaveBeenCalledTimes(1);
    expect(header('Age')).toHaveAttribute('aria-sort', 'ascending');
    expect(props.config?.sorting).toEqual([{ id: 'age', desc: false }]);
  });

  it('a plain props object keeps config controlled: a change the app does not apply is not shown', async () => {
    const onConfigChange = vi.fn();
    const props = {
      columns: flatColumns,
      data: makePeople(5),
      getRowId: (r: Person) => r.id,
      config: defaultLayout(),
      onConfigChange,
    };
    const config = props.config;
    mountGrid(props);
    await fireEvent.click(header('Age'));
    flushSync();
    expect(onConfigChange).toHaveBeenCalledTimes(1);
    expect(onConfigChange.mock.calls[0]![0].sorting).toEqual([{ id: 'age', desc: false }]);
    expect(header('Age')).not.toHaveAttribute('aria-sort', 'ascending');
    expect(props.config).toBe(config);
  });
});
