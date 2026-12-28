import { googleDocsAdapter } from './sites/google-docs-sheets';
import { mapsAdapter } from './sites/maps';
import { wikipediaAdapter } from './sites/wikipedia';
import type { SiteAdapter } from './types';

/** Small curated adapter registry — exceptions only; generic engine handles the rest of the web. */
export const SITE_ADAPTERS: readonly SiteAdapter[] = [
  wikipediaAdapter,
  googleDocsAdapter,
  mapsAdapter,
];

export function findMatchingAdapter(rawUrl: string): SiteAdapter | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }

  for (const adapter of SITE_ADAPTERS) {
    if (adapter.matches(url)) return adapter;
  }
  return null;
}
