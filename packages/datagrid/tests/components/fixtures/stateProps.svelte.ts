// A props object made with `$state`, as an app mounting a component imperatively may pass to `mount()`
// (BindConfigMount.test.ts). Svelte gives every `$bindable` prop of such an object a setter.
export function stateProps<T extends Record<string, unknown>>(props: T): T {
  const state = $state(props);
  return state;
}
