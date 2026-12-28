const RESTRICTED_PROTOCOLS = new Set([
  'chrome:',
  'chrome-extension:',
  'chrome-search:',
  'chrome-untrusted:',
  'devtools:',
  'edge:',
  'brave:',
  'about:',
  'view-source:',
  'data:',
  'blob:',
  'javascript:',
]);

const RESTRICTED_HOSTS = new Set([
  'chromewebstore.google.com',
  'chrome.google.com',
  'microsoftedge.microsoft.com',
]);

/**
 * Known payment checkout, 3DS verification, and CAPTCHA frame host suffixes/patterns.
 * These frames are intentionally left untouched so security widgets and checkouts never break.
 */
const SENSITIVE_FRAME_PATTERNS: readonly RegExp[] = [
  /(^|\.)recaptcha\.net$/i,
  /(^|\.)hcaptcha\.com$/i,
  /(^|\.)challenges\.cloudflare\.com$/i,
  /(^|\.)turnstile\.cloudflare\.com$/i,
  /(^|\.)stripe\.com$/i,
  /(^|\.)stripe\.network$/i,
  /(^|\.)paypal\.com$/i,
  /(^|\.)paypalobjects\.com$/i,
  /(^|\.)adyen\.com$/i,
  /(^|\.)braintreegateway\.com$/i,
  /(^|\.)braintree-api\.com$/i,
  /(^|\.)checkout\.com$/i,
  /(^|\.)squarecdn\.com$/i,
  /(^|\.)squareup\.com$/i,
  /(^|\.)apple\.com$/i,
  /(^|\.)arkoselabs\.com$/i,
  /(^|\.)funcaptcha\.com$/i,
  /(^|\.)geetest\.com$/i,
  /(^|\.)recaptcha\.google\.com$/i,
];

export function normalizeOrigin(rawUrl: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function getHostname(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    return url.hostname || null;
  } catch {
    return null;
  }
}

export function isRestrictedUrl(rawUrl: string | undefined | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return true;
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return true;
  }

  if (RESTRICTED_PROTOCOLS.has(url.protocol)) return true;
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return true;

  const host = url.hostname.toLowerCase();
  if (RESTRICTED_HOSTS.has(host)) {
    // Chrome Web Store pages under chrome.google.com/webstore
    if (host === 'chrome.google.com') {
      return url.pathname.startsWith('/webstore');
    }
    return true;
  }

  // Browser built-in PDF viewer paths
  if (url.pathname.toLowerCase().endsWith('.pdf')) {
    return true;
  }

  return false;
}

export function isSensitiveIframeUrl(rawUrl: string | undefined | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return false;
  }

  const host = url.hostname.toLowerCase();
  const path = url.pathname.toLowerCase();

  if (host === 'www.google.com' || host === 'google.com') {
    if (path.startsWith('/recaptcha')) return true;
  }

  if (SENSITIVE_FRAME_PATTERNS.some((pattern) => pattern.test(host))) {
    // Only skip known sensitive paths on broad apex domains like apple.com
    if (host.endsWith('apple.com')) {
      return path.includes('applepay') || path.includes('auth');
    }
    return true;
  }

  if (/(^|\/)(captcha|recaptcha|hcaptcha|turnstile|checkout|3ds|payment-frame)(\/|$)/i.test(path)) {
    return true;
  }

  return false;
}
