// A production build must not log the grid's development warnings (the coming-soon notes among them). Apps' bundlers
// replace core's `process.env.NODE_ENV`; core's own tests bundle it for a browser, where `process` doesn't exist.
import { warnOnce } from '@gridwise/core';
import { warnComingSoon } from '../../src/core/comingSoon';

afterEach(() => vi.unstubAllEnvs());

test('warnOnce logs nothing in a production build', () => {
  vi.stubEnv('NODE_ENV', 'production');
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  warnOnce('[svelte-gridwise] a development note');
  warnComingSoon('openShortcuts');
  expect(warn).not.toHaveBeenCalled();
  warn.mockRestore();
});
