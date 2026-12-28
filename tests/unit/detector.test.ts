import { describe, expect, it } from 'vitest';
import {
  classifyFromSignals,
  DARK_LUM_THRESHOLD,
  LIGHT_LUM_THRESHOLD,
  LOW_CONFIDENCE_THRESHOLD,
} from '../../src/content/detector';
import { classifyRegionLuminance } from '../../src/content/region-classifier';
import {
  escapeCssIdent,
  isSafeCustomPropertyName,
  isSafeMarkerValue,
  sanitizeCssColorValue,
  sanitizeCssValue,
} from '../../src/content/sanitize';
import type { DetectionSignals } from '../../src/shared/types';

function makeSignals(overrides: Partial<DetectionSignals> = {}): DetectionSignals {
  return {
    rootBackgroundLum: null,
    bodyBackgroundLum: null,
    weightedAreaLum: null,
    lightAreaRatio: 0,
    darkAreaRatio: 0,
    textLum: null,
    colorScheme: null,
    metaColorScheme: null,
    metaThemeColorLum: null,
    hasDarkAttributeHint: false,
    hasLightAttributeHint: false,
    respondsToPrefersDark: false,
    ...overrides,
  };
}

describe('detection engine (classifyFromSignals)', () => {
  it('classifies a pure light site with high confidence', () => {
    const result = classifyFromSignals(
      makeSignals({
        rootBackgroundLum: 1,
        bodyBackgroundLum: 0.98,
        weightedAreaLum: 0.95,
        lightAreaRatio: 1,
        darkAreaRatio: 0,
        textLum: 0.04,
        colorScheme: 'light',
      }),
    );

    expect(result.classification).toBe('light');
    expect(result.lowConfidence).toBe(false);
    expect(result.confidence).toBeGreaterThanOrEqual(0.8);
    expect(result.reason).toContain('Light');
  });

  it('classifies an already-dark site and leaves it untouched', () => {
    const result = classifyFromSignals(
      makeSignals({
        rootBackgroundLum: 0.02,
        bodyBackgroundLum: 0.03,
        weightedAreaLum: 0.04,
        lightAreaRatio: 0,
        darkAreaRatio: 1,
        textLum: 0.85,
        colorScheme: 'dark',
        metaColorScheme: 'dark',
        hasDarkAttributeHint: true,
        respondsToPrefersDark: true,
      }),
    );

    expect(result.classification).toBe('dark');
    expect(result.lowConfidence).toBe(false);
    expect(result.confidence).toBeGreaterThanOrEqual(0.9);
    expect(result.reason).toContain('Already dark');
  });

  it('classifies a mixed page (dark header + light body)', () => {
    const result = classifyFromSignals(
      makeSignals({
        rootBackgroundLum: 1,
        bodyBackgroundLum: 1,
        weightedAreaLum: 0.78,
        lightAreaRatio: 0.8,
        darkAreaRatio: 0.2,
        textLum: 0.05,
      }),
    );

    expect(result.classification).toBe('mixed');
    expect(result.reason).toContain('Mixed');
    expect(result.confidence).toBeGreaterThanOrEqual(0.7);
  });

  it('classifies a mixed page (dark canvas + light cards)', () => {
    const result = classifyFromSignals(
      makeSignals({
        rootBackgroundLum: 0.03,
        bodyBackgroundLum: 0.03,
        weightedAreaLum: 0.28,
        lightAreaRatio: 0.35,
        darkAreaRatio: 0.65,
        textLum: 0.75,
      }),
    );

    expect(result.classification).toBe('mixed');
  });

  it('falls back to low-confidence conservative mode when signals are missing or conflict', () => {
    const empty = classifyFromSignals(makeSignals());
    expect(empty.classification).toBe('light');
    expect(empty.lowConfidence).toBe(true);
    expect(empty.confidence).toBeLessThan(LOW_CONFIDENCE_THRESHOLD);

    const conflicting = classifyFromSignals(
      makeSignals({
        weightedAreaLum: 0.36,
        bodyBackgroundLum: 0.9,
        textLum: 0.8,
        colorScheme: 'dark',
        hasDarkAttributeHint: true,
      }),
    );
    expect(conflicting.lowConfidence).toBe(true);
  });

  it('exports clear WCAG luminance threshold ordering', () => {
    expect(DARK_LUM_THRESHOLD).toBeGreaterThan(0);
    expect(DARK_LUM_THRESHOLD).toBeLessThan(LIGHT_LUM_THRESHOLD);
    expect(LIGHT_LUM_THRESHOLD).toBeLessThan(1);
  });
});

describe('region classifier (classifyRegionLuminance)', () => {
  const white = { r: 255, g: 255, b: 255, a: 1 };
  const dark = { r: 15, g: 23, b: 42, a: 1 };

  it('classifies light, dark, and transparent regions correctly', () => {
    expect(classifyRegionLuminance(white, dark)).toBe('light');
    expect(classifyRegionLuminance(dark, white)).toBe('dark');
    expect(classifyRegionLuminance(null, white)).toBe('inherit');
    expect(classifyRegionLuminance({ r: 255, g: 255, b: 255, a: 0.05 }, dark)).toBe('inherit');
  });

  it('composites semi-transparent fills over parent backdrop', () => {
    expect(classifyRegionLuminance({ r: 255, g: 255, b: 255, a: 0.2 }, dark)).toBe('dark');
    expect(classifyRegionLuminance({ r: 255, g: 255, b: 255, a: 0.9 }, dark)).toBe('light');
  });
});

describe('content sanitizer', () => {
  it('validates custom property names and escapes selectors', () => {
    expect(isSafeCustomPropertyName('--bg-primary')).toBe(true);
    expect(isSafeCustomPropertyName('--spn_color-2')).toBe(true);
    expect(isSafeCustomPropertyName('background')).toBe(false);
    expect(isSafeCustomPropertyName('--bad;color:red')).toBe(false);
    expect(escapeCssIdent('foo:bar.baz')).toContain('\\:');
  });

  it('rejects CSS breakout and script injection payloads', () => {
    expect(sanitizeCssValue('#0b0f14')).toBe('#0b0f14');
    expect(sanitizeCssValue('red; } body { display:none')).toBeNull();
    expect(sanitizeCssValue('url(javascript:alert(1))')).toBeNull();
    expect(sanitizeCssValue('expression(alert(1))')).toBeNull();
    expect(sanitizeCssValue('<style>bad</style>')).toBeNull();
  });

  it('accepts only parseable safe colors and safe marker tokens', () => {
    expect(sanitizeCssColorValue('rgb(17, 24, 32)')).toBe('rgb(17, 24, 32)');
    expect(sanitizeCssColorValue('not-a-color')).toBeNull();
    expect(sanitizeCssColorValue('#fff; color: red')).toBeNull();
    expect(isSafeMarkerValue('light')).toBe(true);
    expect(isSafeMarkerValue('dark_mode-1')).toBe(true);
    expect(isSafeMarkerValue('bad value!')).toBe(false);
  });
});
