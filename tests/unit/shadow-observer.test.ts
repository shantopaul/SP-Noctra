import { describe, expect, it } from 'vitest';
import { isSpNoctraOwnedAttr, isThemeToggleAttribute } from '../../src/content/observer';
import {
  generateIframeThemeCss,
  generateShadowThemeCss,
  isSafeIframeHref,
} from '../../src/content/shadow-iframe';
import { THEMES } from '../../src/shared/themes';

describe('observer guards', () => {
  it('identifies SP Noctra-owned attributes to prevent self-mutation loops', () => {
    expect(isSpNoctraOwnedAttr('data-sp-noctra')).toBe(true);
    expect(isSpNoctraOwnedAttr('data-sp-noctra-active')).toBe(true);
    expect(isSpNoctraOwnedAttr('data-sp-noctra-region')).toBe(true);
    expect(isSpNoctraOwnedAttr('data-theme')).toBe(false);
    expect(isSpNoctraOwnedAttr('class')).toBe(false);
    expect(isSpNoctraOwnedAttr(null)).toBe(false);
  });

  it('matches known site theme-toggle attributes', () => {
    expect(isThemeToggleAttribute('class')).toBe(true);
    expect(isThemeToggleAttribute('data-theme')).toBe(true);
    expect(isThemeToggleAttribute('data-bs-theme')).toBe(true);
    expect(isThemeToggleAttribute('data-color-mode')).toBe(true);
    expect(isThemeToggleAttribute('aria-label')).toBe(false);
    expect(isThemeToggleAttribute(null)).toBe(false);
  });
});

describe('shadow-iframe theming', () => {
  it('generates clean shadow DOM CSS without invert() and with optional media dimming', () => {
    const withDim = generateShadowThemeCss(THEMES.midnight, 10);
    expect(withDim).not.toMatch(/invert\s*\(/i);
    expect(withDim).toContain(':host {');
    expect(withDim).toContain(`--spn-base: ${THEMES.midnight.base};`);
    expect(withDim).toContain('color-scheme: dark;');
    expect(withDim).toContain('filter: brightness(0.9)');

    const noDim = generateShadowThemeCss(THEMES.amoled, 0);
    expect(noDim).not.toContain('filter: brightness(');
  });

  it('wraps iframe CSS in print and forced-colors media guards', () => {
    const css = generateIframeThemeCss(THEMES.graphite, 10);
    expect(css).toContain('@media not print');
    expect(css).toContain('@media not (forced-colors: active)');
    expect(css).toContain('html, body {');
    expect(css).not.toMatch(/invert\s*\(/i);
  });

  it('skips sensitive payment and CAPTCHA iframes while allowing normal/blank frames', () => {
    expect(isSafeIframeHref('')).toBe(true);
    expect(isSafeIframeHref(null)).toBe(true);
    expect(isSafeIframeHref('https://example.com/embed/chart')).toBe(true);
    expect(isSafeIframeHref('https://js.stripe.com/v3/elements.html')).toBe(false);
    expect(isSafeIframeHref('https://www.paypal.com/checkoutnow')).toBe(false);
    expect(isSafeIframeHref('https://www.google.com/recaptcha/api2/anchor')).toBe(false);
    expect(isSafeIframeHref('https://challenges.cloudflare.com/turnstile')).toBe(false);
  });
});
