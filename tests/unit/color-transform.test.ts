import { describe, expect, it } from 'vitest';
import {
  getContrastRatio,
  getRelativeLuminance,
  WCAG_AA_NORMAL,
} from '../../src/shared/color/contrast';
import { rgbaToOklch } from '../../src/shared/color/convert';
import { transformGradientValue, transformShadowValue } from '../../src/shared/color/gradient';
import { parseColor } from '../../src/shared/color/parse';
import {
  applyComfortToPalette,
  clearColorTransformCache,
  transformColor,
  transformColorString,
} from '../../src/shared/color/transform';
import { DEFAULT_COMFORT } from '../../src/shared/schema';
import { THEMES } from '../../src/shared/themes';

const midnight = THEMES.midnight;

describe('color transformation engine', () => {
  it('maps white and light gray surfaces to layered dark theme depths', () => {
    const white = parseColor('#ffffff')!;
    const lightGray = parseColor('#f3f4f6')!;

    const baseOut = transformColor(white, 'background', midnight);
    const cardOut = transformColor(white, 'surface', midnight);
    const grayOut = transformColor(lightGray, 'surface', midnight);
    const modalOut = transformColor(white, 'elevated', midnight);

    expect(baseOut).toEqual(parseColor(midnight.base));
    expect(cardOut).toEqual(parseColor(midnight.surface));
    expect(modalOut).toEqual(parseColor(midnight.elevated));
    expect(getRelativeLuminance(baseOut)).toBeLessThan(getRelativeLuminance(cardOut));
    expect(getRelativeLuminance(grayOut)).toBeGreaterThan(getRelativeLuminance(baseOut));
  });

  it('leaves already-dark backgrounds untouched', () => {
    const darkBg = parseColor('#121821')!;
    expect(transformColor(darkBg, 'background', midnight)).toEqual(darkBg);
  });

  it('preserves brand hue on chromatic surfaces and caps chroma', () => {
    const brightBlueTint = parseColor('#dbeafe')!;
    const transformed = transformColor(brightBlueTint, 'surface', midnight);
    expect(getRelativeLuminance(transformed)).toBeLessThan(0.15);
    expect(transformed.b).toBeGreaterThan(transformed.r);
    expect(rgbaToOklch(transformed).C).toBeLessThanOrEqual(0.12);
  });

  it('ensures WCAG AA contrast for transformed dark and colored text', () => {
    const surface = parseColor(midnight.surface)!;
    const blackText = parseColor('#111827')!;
    const linkBlue = parseColor('#1d4ed8')!;
    const grayMuted = parseColor('#6b7280')!;

    expect(
      getContrastRatio(transformColor(blackText, 'text', midnight, surface), surface),
    ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
    expect(
      getContrastRatio(transformColor(linkBlue, 'text', midnight, surface), surface),
    ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
    expect(
      getContrastRatio(transformColor(grayMuted, 'text', midnight, surface), surface),
    ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
  });

  it('applies brightness, contrast, and warmth without losing text contrast', () => {
    const warmPalette = applyComfortToPalette(midnight, {
      brightness: 90,
      contrast: 110,
      warmth: 75,
      dimMedia: 10,
    });
    const base = parseColor(warmPalette.base)!;
    const text = parseColor(warmPalette.text)!;
    const defaultBase = parseColor(midnight.base)!;

    // Warmth shifts red slightly higher relative to blue compared to cool Midnight default.
    expect(base.r - base.b).toBeGreaterThan(defaultBase.r - defaultBase.b);
    expect(getContrastRatio(text, base)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);

    const unchanged = applyComfortToPalette(midnight, DEFAULT_COMFORT);
    expect(unchanged.base.toLowerCase()).toBe(midnight.base.toLowerCase());
  });

  it('caches string transforms and clears cache cleanly', () => {
    clearColorTransformCache();
    expect(transformColorString('#ffffff', 'background', midnight)).toBe('rgb(11, 15, 20)');
    expect(transformColorString('var(--unknown)', 'background', midnight)).toBeNull();
    clearColorTransformCache();
  });

  it('transforms gradient stops and shadows safely', () => {
    const grad = transformGradientValue(
      'linear-gradient(135deg, #ffffff 0%, #dbeafe 100%)',
      midnight,
    );
    expect(grad).toContain('linear-gradient(135deg,');
    expect(grad).not.toContain('#ffffff');
    expect(grad).not.toContain('#dbeafe');

    const shadow = transformShadowValue('0 4px 12px rgba(0, 0, 0, 0.12)', 'box');
    expect(shadow).toContain('rgba(0, 0, 0,');
  });
});
