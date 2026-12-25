/**
 * React's `useRepoStats` (`components/RepoLinks.tsx`): weekly npm downloads and GitHub stars, cached for an hour per
 * browser session (GitHub allows 60 requests an hour). `@gridwise/svelte` has no former package name to add up.
 * As in React, a result with neither count is stored but read as a miss, so a failed fetch is retried on the next page
 * load (kept for parity, Phase 8).
 */
import { onMount } from 'svelte';

export const NPM_PACKAGE = '@gridwise/svelte';
export const GITHUB_REPO = 'normanaranez/svelte-gridwise';

const CACHE_KEY = 'docs:repo-stats';
const CACHE_MS = 60 * 60 * 1000;

export interface Stats {
  downloads?: number;
  stars?: number;
}

async function weeklyDownloads(name: string, signal: AbortSignal): Promise<number | undefined> {
  const res = await fetch(`https://api.npmjs.org/downloads/point/last-week/${name}`, { signal });
  if (!res.ok) return undefined; // npm has no stats yet for brand-new packages
  const body = (await res.json()) as { downloads?: unknown };
  return typeof body.downloads === 'number' ? body.downloads : undefined;
}

async function loadStats(signal: AbortSignal): Promise<Stats> {
  const [downloads, stars] = await Promise.all([
    weeklyDownloads(NPM_PACKAGE, signal).catch(() => undefined),
    fetch(`https://api.github.com/repos/${GITHUB_REPO}`, { signal })
      .then((r) => (r.ok ? (r.json() as Promise<{ stargazers_count?: unknown }>) : undefined))
      .then((b) => (typeof b?.stargazers_count === 'number' ? b.stargazers_count : undefined))
      .catch(() => undefined),
  ]);
  return { downloads, stars };
}

function cached(): Stats {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? 'null') as { at: number; stats: Stats } | null;
    return c && Date.now() - c.at < CACHE_MS ? c.stats : {};
  } catch {
    return {};
  }
}

/**
 * The counts, read on mount: the pages are prerendered, so the cache (and the fetch) wait for the browser, or hydration
 * would see a different header than the server rendered.
 */
export function repoStats(): { readonly current: Stats } {
  let stats = $state.raw<Stats>({});
  onMount(() => {
    stats = cached();
    if (stats.downloads !== undefined || stats.stars !== undefined) return;
    const controller = new AbortController();
    void loadStats(controller.signal).then((s) => {
      if (controller.signal.aborted) return;
      stats = s;
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), stats: s }));
      } catch {
        // storage unavailable: refetch next time
      }
    });
    return () => controller.abort();
  });
  return {
    get current() {
      return stats;
    },
  };
}
