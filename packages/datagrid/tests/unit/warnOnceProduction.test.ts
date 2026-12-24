// A production build must not log the grid's development warnings (the coming-soon notes among them). Apps' bundlers
// resolve `esm-env` to DEV = false under the "production" condition; `process` doesn't exist in a browser, so a
// `process.env` read can't tell (it warned in production builds before, as React's still does).
import { vi } from 'vitest';

vi.mock('esm-env', () => ({ DEV: false, BROWSER: true, NODE: false }));

test('warnOnce logs nothing in a production build', async () => {
  const { warnOnce } = await import('../../src/core/warnOnce');
  const { warnComingSoon } = await import('../../src/core/comingSoon');
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  warnOnce('[svelte-gridwise] a development note');
  warnComingSoon('openShortcuts');
  expect(warn).not.toHaveBeenCalled();
  warn.mockRestore();
});
