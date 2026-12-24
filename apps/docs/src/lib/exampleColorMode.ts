/**
 * The site's light/dark mode, for examples to pass to `<DataGrid colorMode>`. React's ExampleFrame wraps every example
 * in `DataGridThemeProvider`; that provider is still coming soon here, so the frame (Example.svelte) puts the mode in a
 * context and each example passes it on itself. Outside a frame it follows the site theme directly.
 */
import { getContext, setContext } from 'svelte';
import { theme, type ColorMode } from './theme.svelte.ts';

export interface ExampleColorMode {
  readonly current: ColorMode;
}

const KEY = Symbol('docs-example-color-mode');

/** Called by the example frame. A getter, so examples follow theme switches without remounting. */
export function provideExampleColorMode(mode: ExampleColorMode): void {
  setContext(KEY, mode);
}

/** Call while the example initialises; read `.current` in the markup: `<DataGrid colorMode={colorMode.current} />`. */
export function exampleColorMode(): ExampleColorMode {
  return (
    getContext<ExampleColorMode | undefined>(KEY) ?? {
      get current() {
        return theme.mode;
      },
    }
  );
}
