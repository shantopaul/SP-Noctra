import { BRAND } from '../shared/brand';
import type { IconState } from '../shared/types';

function iconPaths(state: IconState): Record<string, string> {
  return {
    '16': `icons/${state}-16.png`,
    '32': `icons/${state}-32.png`,
    '48': `icons/${state}-48.png`,
    '128': `icons/${state}-128.png`,
  };
}

/**
 * Updates the toolbar icon variant and tooltip for a single tab.
 * Uses subtle vector-rendered variants (active blue crescent / inactive slate / disabled slash).
 */
export async function setTabIconState(
  tabId: number,
  state: IconState,
  detail?: string,
): Promise<void> {
  const title = detail ? `${BRAND.name} — ${detail}` : `${BRAND.name} — ${BRAND.tagline}`;
  try {
    await Promise.all([
      chrome.action.setIcon({ tabId, path: iconPaths(state) }),
      chrome.action.setTitle({ tabId, title }),
      chrome.action.setBadgeText({ tabId, text: '' }),
    ]);
  } catch {
    // Tab may have closed before icon update resolved; safe to ignore.
  }
}

export function deriveIconState(params: {
  restricted: boolean;
  active: boolean;
  siteDisabled: boolean;
  globalOff: boolean;
}): IconState {
  if (params.restricted) return 'inactive';
  if (params.siteDisabled || params.globalOff) return 'disabled';
  return params.active ? 'active' : 'inactive';
}
