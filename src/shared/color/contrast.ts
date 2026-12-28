import type { RgbaColor } from '../types';
import { compositeOver, oklchToRgba, rgbaToOklch, srgbToLinear } from './convert';

export const WCAG_AA_NORMAL = 4.5;
export const WCAG_AA_LARGE = 3.0;

/**
 * WCAG 2.1 relative luminance (0 = black, 1 = white).
 */
export function getRelativeLuminance(color: RgbaColor): number {
  const r = srgbToLinear(color.r / 255);
  const g = srgbToLinear(color.g / 255);
  const b = srgbToLinear(color.b / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * WCAG 2.1 contrast ratio (1.0 to 21.0).
 * Composites translucent foreground over background before measuring.
 */
export function getContrastRatio(foreground: RgbaColor, background: RgbaColor): number {
  const effectiveFg = foreground.a < 0.999 ? compositeOver(foreground, background) : foreground;
  const lumA = getRelativeLuminance(effectiveFg);
  const lumB = getRelativeLuminance(background);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function meetsContrast(
  foreground: RgbaColor,
  background: RgbaColor,
  minRatio: number = WCAG_AA_NORMAL,
): boolean {
  return getContrastRatio(foreground, background) >= minRatio;
}

/**
 * Adjusts foreground OKLCH lightness (preserving hue and keeping saturation comfortable)
 * until it meets `minRatio` against `background`.
 */
export function ensureContrast(
  foreground: RgbaColor,
  background: RgbaColor,
  minRatio: number = WCAG_AA_NORMAL,
): RgbaColor {
  if (getContrastRatio(foreground, background) >= minRatio) {
    return foreground;
  }

  const bgLum = getRelativeLuminance(background);
  const preferLighter = bgLum < 0.45;
  const lch = rgbaToOklch(foreground);

  // Binary search in the higher-contrast direction while preserving hue.
  let best: RgbaColor | null = null;
  let low = preferLighter ? lch.L : 0;
  let high = preferLighter ? 1 : lch.L;

  for (let i = 0; i < 16; i += 1) {
    const mid = (low + high) / 2;
    // Gently soften chroma near extreme lightness so whites/blacks stay natural and within gamut.
    const chromaScale = mid > 0.85 ? Math.max(0.25, (1 - mid) / 0.15) : 1;
    const candidate = oklchToRgba({
      L: mid,
      C: lch.C * chromaScale,
      h: lch.h,
      alpha: foreground.a,
    });
    const ratio = getContrastRatio(candidate, background);

    if (ratio >= minRatio) {
      best = candidate;
      if (preferLighter) high = mid;
      else low = mid;
    } else if (preferLighter) {
      low = mid;
    } else {
      high = mid;
    }
  }

  if (best) return best;

  // Fallback to pure high-contrast direction (rare edge cases where chroma shifts gamut).
  const fallback = preferLighter
    ? { r: 245, g: 245, b: 245, a: foreground.a }
    : { r: 16, g: 16, b: 16, a: foreground.a };
  return getContrastRatio(fallback, background) >= getContrastRatio(foreground, background)
    ? fallback
    : foreground;
}
