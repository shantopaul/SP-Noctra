import { describe, expect, it } from 'vitest';
import {
  ensureContrast,
  getContrastRatio,
  getRelativeLuminance,
  meetsContrast,
  WCAG_AA_NORMAL,
} from '../../src/shared/color/contrast';
import { rgbaToOklch } from '../../src/shared/color/convert';

describe('WCAG luminance & contrast', () => {
  it('computes exact luminance for black and white', () => {
    expect(getRelativeLuminance({ r: 0, g: 0, b: 0, a: 1 })).toBeCloseTo(0, 6);
    expect(getRelativeLuminance({ r: 255, g: 255, b: 255, a: 1 })).toBeCloseTo(1, 6);
  });

  it('computes 21:1 contrast between pure black and pure white', () => {
    const black = { r: 0, g: 0, b: 0, a: 1 };
    const white = { r: 255, g: 255, b: 255, a: 1 };
    expect(getContrastRatio(black, white)).toBeCloseTo(21, 1);
    expect(getContrastRatio(black, black)).toBeCloseTo(1, 4);
  });

  it('composites translucent foreground over background before measuring', () => {
    const bg = { r: 11, g: 15, b: 20, a: 1 };
    const opaqueWhite = { r: 255, g: 255, b: 255, a: 1 };
    const faintWhite = { r: 255, g: 255, b: 255, a: 0.2 };
    expect(getContrastRatio(faintWhite, bg)).toBeLessThan(getContrastRatio(opaqueWhite, bg));
  });

  it('adjusts low-contrast foreground to pass WCAG AA while preserving hue', () => {
    const darkBg = { r: 17, g: 24, b: 32, a: 1 };
    const dimBlue = { r: 26, g: 52, b: 102, a: 1 };
    expect(meetsContrast(dimBlue, darkBg, WCAG_AA_NORMAL)).toBe(false);

    const adjusted = ensureContrast(dimBlue, darkBg, WCAG_AA_NORMAL);
    expect(getContrastRatio(adjusted, darkBg)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);

    const hueBefore = rgbaToOklch(dimBlue).h;
    const hueAfter = rgbaToOklch(adjusted).h;
    expect(Math.abs(hueBefore - hueAfter)).toBeLessThan(5);
  });
});
