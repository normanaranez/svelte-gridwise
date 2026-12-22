/** React's `useWarnOnce`: warns once per page load while `condition` holds, from an effect (never on the server). */
import { warnOnce } from './warnOnce';

export * from './warnOnce';

export function useWarnOnce(condition: () => boolean, message: string): void {
  $effect(() => {
    if (condition()) warnOnce(message);
  });
}
