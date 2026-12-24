import { error } from '@sveltejs/kit';

// Phase 1 spike pages stay out of the public site: they're built (and prerendered) only with VITE_DOCS_SPIKES=1, which
// the e2e build sets so e2e/spikes/* keep running. Elsewhere they 404, also when the client router reaches them.
const enabled = import.meta.env.VITE_DOCS_SPIKES === '1';

export const prerender = enabled;

export function load() {
  if (!enabled) error(404, 'Not found');
}
