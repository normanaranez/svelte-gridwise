// Svelte-only: a `ref.views` action called from an app's own `$effect` must not subscribe that effect to what the
// action reads (the views list, the config). React's actions never subscribe anything; here a subscribed effect would
// save again every time the list it just changed updates, until Svelte stops it.
import { render } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { expect, it } from 'vitest';
import { DataGrid } from '../../src';
import { flatColumns, makePeople, type Person } from '../fixtures';

it('an app effect that saves a view runs once', () => {
  const { component: ref } = render(DataGrid<Person>, { columns: flatColumns, data: makePeople(3), getRowId: (r: Person) => r.id });
  let runs = 0;
  const stop = $effect.root(() => {
    $effect(() => {
      runs++;
      ref.views.saveAsNew('Mine');
    });
  });
  flushSync();
  expect(runs).toBe(1);
  expect(ref.views.state.views.map((v) => v.name)).toEqual(['Mine']);
  stop();
});
