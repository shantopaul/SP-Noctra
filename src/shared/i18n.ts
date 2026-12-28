/**
 * Safe chrome.i18n helper that falls back cleanly when executed outside an extension context.
 */
export function t(key: string, fallback: string, substitutions?: string | string[]): string {
  try {
    if (
      typeof chrome !== 'undefined' &&
      chrome.i18n &&
      typeof chrome.i18n.getMessage === 'function'
    ) {
      const msg = chrome.i18n.getMessage(key, substitutions);
      if (msg) return msg;
    }
  } catch {
    // Ignore context errors and use fallback copy.
  }
  return fallback;
}
