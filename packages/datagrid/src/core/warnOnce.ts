import { DEV } from 'esm-env';

const warned = new Set<string>();

// `esm-env` is resolved by the app's bundler through export conditions ("production" → false), as Svelte does. React
// reads `process.env` at run time, which doesn't exist in a browser, so it also warned in production builds (D43).
const isDev = (): boolean => DEV;

/** Logs `message` once per page load, in development only. */
export function warnOnce(message: string): void {
  if (warned.has(message) || !isDev()) return;
  warned.add(message);
  console.warn(message);
}

/** Test helper: forget which warnings were logged. */
export function resetWarnings(): void {
  warned.clear();
}
