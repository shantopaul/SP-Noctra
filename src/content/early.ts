import { isScheduleActive } from '../shared/schedule';
import { isRestrictedUrl, isSensitiveIframeUrl, normalizeOrigin } from '../shared/url';

const EARLY_STYLE_ID = 'sp-noctra-early-style';
const EARLY_ATTR = 'data-sp-noctra-early';
const CACHE_KEY = 'spNoctraCache';
const SETTINGS_KEY = 'spNoctraSettingsFallback';

/** Mirror of theme base colors for ultra-small document_start payload (no color engine import). */
const THEME_BASE_HEX: Readonly<Record<string, string>> = {
  midnight: '#0B0F14',
  graphite: '#101012',
  'warm-dark': '#14100D',
  amoled: '#000000',
};

function buildEarlyCss(baseHex: string): string {
  return [
    '@media not print {',
    '  @media not (forced-colors: active) {',
    `    html[${EARLY_ATTR}="1"] {`,
    `      background-color: ${baseHex} !important;`,
    '      color-scheme: dark !important;',
    '    }',
    `    html[${EARLY_ATTR}="1"] body {`,
    `      background-color: ${baseHex} !important;`,
    '    }',
    '  }',
    '}',
  ].join('\n');
}

function removeEarlyStyle(): void {
  document.documentElement?.removeAttribute(EARLY_ATTR);
  document.getElementById(EARLY_STYLE_ID)?.remove();
}

function applyEarlyStyle(baseHex: string): void {
  const root = document.documentElement;
  if (!root) return;

  root.setAttribute(EARLY_ATTR, '1');
  let styleEl = document.getElementById(EARLY_STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = EARLY_STYLE_ID;
    styleEl.setAttribute('data-sp-noctra', 'early');
    (document.head ?? root).appendChild(styleEl);
  }
  styleEl.textContent = buildEarlyCss(baseHex);
}

function shouldSkipProvisional(
  rawSettings: Record<string, unknown> | undefined,
  rawCache: Record<string, unknown> | undefined,
  origin: string,
): { skip: boolean; baseHex: string } {
  const defaultBase = THEME_BASE_HEX['midnight']!;
  if (!rawSettings) {
    return { skip: false, baseHex: defaultBase };
  }

  const globalMode =
    typeof rawSettings['globalMode'] === 'string' ? rawSettings['globalMode'] : 'auto';
  const themeId = typeof rawSettings['themeId'] === 'string' ? rawSettings['themeId'] : 'midnight';
  const siteRules = rawSettings['siteRules'] as Record<string, Record<string, unknown>> | undefined;
  const rule = siteRules?.[origin];
  const ruleMode = typeof rule?.['mode'] === 'string' ? rule['mode'] : undefined;
  const ruleTheme = typeof rule?.['themeId'] === 'string' ? rule['themeId'] : undefined;
  const baseHex = THEME_BASE_HEX[ruleTheme ?? themeId] ?? defaultBase;

  // Per-site rule always overrides global mode.
  if (ruleMode === 'never') return { skip: true, baseHex };
  if (ruleMode === 'always') return { skip: false, baseHex };

  if (globalMode === 'off') return { skip: true, baseHex };
  if (globalMode === 'always') return { skip: false, baseHex };

  if (globalMode === 'system') {
    const prefersDark =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (!prefersDark) return { skip: true, baseHex };
  }

  if (globalMode === 'schedule') {
    const schedule = rawSettings['schedule'] as { start?: string; end?: string } | undefined;
    if (
      schedule?.start &&
      schedule?.end &&
      !isScheduleActive({ start: schedule.start, end: schedule.end })
    ) {
      return { skip: true, baseHex };
    }
  }

  // On repeat visits, honor cached dark detection immediately to prevent double-darkening.
  const cached = rawCache?.[origin] as { detected?: string; confidence?: number } | undefined;
  if (
    cached?.detected === 'dark' &&
    typeof cached.confidence === 'number' &&
    cached.confidence >= 0.58
  ) {
    return { skip: true, baseHex };
  }

  return { skip: false, baseHex };
}

(() => {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const href = window.location?.href;
  if (isRestrictedUrl(href)) return;
  if (window !== window.top && isSensitiveIframeUrl(href)) return;

  const origin = normalizeOrigin(href);
  if (!origin) return;

  // Paint default dark base synchronously before first paint to guarantee zero white flash.
  applyEarlyStyle(THEME_BASE_HEX['midnight']!);

  try {
    chrome.storage.local.get([SETTINGS_KEY, CACHE_KEY], (result) => {
      if (chrome.runtime.lastError) return;
      // Engine may have already taken over and removed the provisional layer.
      if (!document.documentElement?.hasAttribute(EARLY_ATTR)) return;

      const rawSettings = (result as Record<string, unknown>)[SETTINGS_KEY] as
        Record<string, unknown> | undefined;
      const rawCache = (result as Record<string, unknown>)[CACHE_KEY] as
        Record<string, unknown> | undefined;

      const decision = shouldSkipProvisional(rawSettings, rawCache, origin);
      if (decision.skip) {
        removeEarlyStyle();
      } else {
        applyEarlyStyle(decision.baseHex);
      }
    });
  } catch {
    // Fail gracefully if storage is unavailable.
  }
})();
