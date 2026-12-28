import { describe, expect, it } from 'vitest';
import { isExtensionMessage } from '../../src/shared/messages';
import { isRestrictedUrl, isSensitiveIframeUrl, normalizeOrigin } from '../../src/shared/url';

describe('url helpers', () => {
  it('normalizes http/https origins only', () => {
    expect(normalizeOrigin('https://Example.COM/docs?a=1')).toBe('https://example.com');
    expect(normalizeOrigin('http://localhost:3000/app')).toBe('http://localhost:3000');
    expect(normalizeOrigin('chrome://settings')).toBeNull();
    expect(normalizeOrigin('file:///tmp/a.html')).toBeNull();
  });

  it('flags browser-restricted URLs accurately', () => {
    expect(isRestrictedUrl('chrome://extensions')).toBe(true);
    expect(isRestrictedUrl('https://chromewebstore.google.com/detail/abc')).toBe(true);
    expect(isRestrictedUrl('https://chrome.google.com/webstore/category/ext')).toBe(true);
    expect(isRestrictedUrl('https://example.com/report.pdf')).toBe(true);
    expect(isRestrictedUrl('https://example.com/docs')).toBe(false);
  });

  it('identifies sensitive payment and CAPTCHA iframes', () => {
    expect(isSensitiveIframeUrl('https://js.stripe.com/v3/controller.html')).toBe(true);
    expect(isSensitiveIframeUrl('https://www.google.com/recaptcha/api2/anchor')).toBe(true);
    expect(isSensitiveIframeUrl('https://challenges.cloudflare.com/cdn-cgi/challenge')).toBe(true);
    expect(isSensitiveIframeUrl('https://hcaptcha.com/captcha')).toBe(true);
    expect(isSensitiveIframeUrl('https://www.paypal.com/checkoutnow')).toBe(true);
    expect(isSensitiveIframeUrl('https://docs.example.com/embed')).toBe(false);
  });
});

describe('message validator', () => {
  it('accepts valid typed messages', () => {
    expect(isExtensionMessage({ type: 'SPN_GET_SETTINGS' })).toBe(true);
    expect(isExtensionMessage({ type: 'SPN_SET_GLOBAL_MODE', mode: 'schedule' })).toBe(true);
    expect(isExtensionMessage({ type: 'SPN_SET_THEME', themeId: 'amoled' })).toBe(true);
    expect(
      isExtensionMessage({
        type: 'SPN_REPORT_DETECTION',
        origin: 'https://example.com',
        detected: 'light',
        confidence: 0.92,
        lowConfidence: false,
        active: true,
        statusMessage: 'Detected: Light — premium dark applied',
      }),
    ).toBe(true);
  });

  it('rejects malformed or unknown messages', () => {
    expect(isExtensionMessage(null)).toBe(false);
    expect(isExtensionMessage({ type: 'UNKNOWN' })).toBe(false);
    expect(isExtensionMessage({ type: 'SPN_SET_GLOBAL_MODE', mode: 'invalid' })).toBe(false);
    expect(isExtensionMessage({ type: 'SPN_SET_THEME', themeId: 'rainbow' })).toBe(false);
  });
});
