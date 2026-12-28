import type { ComfortSettings, RgbaColor, ThemePalette } from '../types';
import { ensureContrast, getRelativeLuminance, WCAG_AA_LARGE, WCAG_AA_NORMAL } from './contrast';
import { clamp01, mixRgba, oklchToRgba, rgbaToCss, rgbaToHex, rgbaToOklch } from './convert';
import { parseColor } from './parse';

export type ColorRole = 'background' | 'surface' | 'elevated' | 'text' | 'border' | 'accent';

const MAX_CACHE_SIZE = 1_500;
const transformCache = new Map<string, string>();

const WARM_TINT: RgbaColor = { r: 255, g: 196, b: 120, a: 1 };

export function clearColorTransformCache(): void {
  transformCache.clear();
}

function cacheSet(key: string, value: string): void {
  if (transformCache.size >= MAX_CACHE_SIZE) {
    // Drop oldest entry (FIFO eviction) to keep memory strictly bounded.
    const oldest = transformCache.keys().next().value;
    if (oldest !== undefined) transformCache.delete(oldest);
  }
  transformCache.set(key, value);
}

/**
 * Applies Brightness (70–120%), Contrast (75–125%), and Warmth (0–100%) directly in color math
 * — never via a whole-page CSS filter.
 */
export function applyComfortToColor(
  color: RgbaColor,
  comfort: ComfortSettings,
  isBackgroundRole: boolean,
): RgbaColor {
  const bFactor = comfort.brightness / 100;
  const cFactor = comfort.contrast / 100;
  const warmthRatio = clamp01(comfort.warmth / 100);

  let next = color;

  if (Math.abs(bFactor - 1) > 0.005 || Math.abs(cFactor - 1) > 0.005) {
    const lch = rgbaToOklch(next);
    // Shift lightness gently for brightness; pivot around mid-dark tone for contrast.
    let L = lch.L;
    if (isBackgroundRole) {
      L = clamp01(L * bFactor + (bFactor > 1 ? (bFactor - 1) * 0.08 : 0));
      L = clamp01((L - 0.14) * cFactor + 0.14);
      // Keep backgrounds anchored in the dark range.
      L = Math.min(0.32, L);
    } else {
      L = clamp01(L * (0.85 + 0.15 * bFactor));
      L = clamp01((L - 0.52) * cFactor + 0.52);
    }
    next = oklchToRgba({ L, C: lch.C, h: lch.h, alpha: next.a });
  }

  if (warmthRatio > 0.005) {
    // Subtle blue-light reduction shifting tones subtly toward warm amber.
    const strength = isBackgroundRole ? warmthRatio * 0.08 : warmthRatio * 0.18;
    next = { ...mixRgba(WARM_TINT, next, strength), a: next.a };
  }

  return next;
}

/**
 * Returns a copy of `palette` adjusted with the user's live eye-comfort controls.
 */
export function applyComfortToPalette(
  palette: ThemePalette,
  comfort: ComfortSettings,
): ThemePalette {
  const parseOr = (hex: string, fallback: RgbaColor): RgbaColor => parseColor(hex) ?? fallback;

  const base = applyComfortToColor(
    parseOr(palette.base, { r: 11, g: 15, b: 20, a: 1 }),
    comfort,
    true,
  );
  const surface = applyComfortToColor(
    parseOr(palette.surface, { r: 17, g: 24, b: 32, a: 1 }),
    comfort,
    true,
  );
  const elevated = applyComfortToColor(
    parseOr(palette.elevated, { r: 23, g: 33, b: 43, a: 1 }),
    comfort,
    true,
  );
  const border = applyComfortToColor(
    parseOr(palette.border, { r: 38, g: 50, b: 65, a: 1 }),
    comfort,
    true,
  );

  const text = ensureContrast(
    applyComfortToColor(parseOr(palette.text, { r: 230, g: 237, b: 243, a: 1 }), comfort, false),
    surface,
    WCAG_AA_NORMAL,
  );
  const secondary = ensureContrast(
    applyComfortToColor(
      parseOr(palette.secondary, { r: 183, g: 195, b: 207, a: 1 }),
      comfort,
      false,
    ),
    surface,
    WCAG_AA_NORMAL,
  );
  const muted = ensureContrast(
    applyComfortToColor(parseOr(palette.muted, { r: 154, g: 169, b: 184, a: 1 }), comfort, false),
    elevated,
    WCAG_AA_NORMAL,
  );
  const accent = ensureContrast(
    applyComfortToColor(parseOr(palette.accent, { r: 110, g: 168, b: 254, a: 1 }), comfort, false),
    elevated,
    WCAG_AA_NORMAL,
  );

  return {
    ...palette,
    base: rgbaToHex(base),
    surface: rgbaToHex(surface),
    elevated: rgbaToHex(elevated),
    border: rgbaToHex(border),
    text: rgbaToHex(text),
    secondary: rgbaToHex(secondary),
    muted: rgbaToHex(muted),
    accent: rgbaToHex(accent),
  };
}

/**
 * Remaps a single light-mode color into a layered dark-mode color while preserving hue,
 * capping saturation to prevent neon glare, and enforcing WCAG contrast where applicable.
 */
export function transformColor(
  color: RgbaColor,
  role: ColorRole,
  palette: ThemePalette,
  backdrop?: RgbaColor,
): RgbaColor {
  if (color.a <= 0.01) return color;

  const baseBg = parseColor(palette.base) ?? { r: 11, g: 15, b: 20, a: 1 };
  const surfaceBg = parseColor(palette.surface) ?? { r: 17, g: 24, b: 32, a: 1 };
  const elevatedBg = parseColor(palette.elevated) ?? { r: 23, g: 33, b: 43, a: 1 };
  const borderBg = parseColor(palette.border) ?? { r: 38, g: 50, b: 65, a: 1 };
  const effectiveBackdrop = backdrop ?? surfaceBg;

  const lch = rgbaToOklch(color);
  const lum = getRelativeLuminance(color);

  if (role === 'background' || role === 'surface' || role === 'elevated') {
    // Already dark backgrounds stay untouched (subtle cap on harsh pure white only).
    if (lum < 0.14) return color;

    // Low-chroma neutral surfaces map cleanly onto semantic theme layers so depth survives.
    if (lch.C < 0.045) {
      if (role === 'elevated') {
        return { ...elevatedBg, a: color.a };
      }
      if (lum > 0.92) {
        return { ...(role === 'background' ? baseBg : surfaceBg), a: color.a };
      }
      if (lum > 0.72) {
        return { ...surfaceBg, a: color.a };
      }
      return { ...elevatedBg, a: color.a };
    }

    // Chromatic light surfaces (badges, tinted banners, callouts) keep their hue softly in dark range.
    const targetL = 0.19 + (1 - lch.L) * 0.16;
    const cappedC = Math.min(lch.C * 0.72, 0.11);
    return oklchToRgba({ L: Math.min(0.32, targetL), C: cappedC, h: lch.h, alpha: color.a });
  }

  if (role === 'border') {
    if (lum < 0.18) return color;
    if (lch.C < 0.04) {
      return { ...borderBg, a: Math.min(color.a, 0.95) };
    }
    const targetL = Math.min(0.46, Math.max(0.28, 0.48 - (lch.L - 0.5) * 0.25));
    return oklchToRgba({ L: targetL, C: Math.min(lch.C * 0.65, 0.12), h: lch.h, alpha: color.a });
  }

  if (role === 'accent') {
    // Preserve brand hue, cap neon chroma, ensure UI/text contrast against backdrop.
    const cappedC = Math.min(lch.C, 0.18);
    const adjusted = oklchToRgba({
      L: Math.max(0.62, Math.min(0.8, lch.L < 0.55 ? 0.68 : lch.L)),
      C: cappedC,
      h: lch.h,
      alpha: color.a,
    });
    return ensureContrast(adjusted, effectiveBackdrop, WCAG_AA_LARGE);
  }

  // role === 'text'
  if (lch.C < 0.03) {
    // Neutral text: map dark ink cleanly into crisp theme light range and enforce AA contrast.
    const targetL = Math.min(0.95, Math.max(0.68, 0.96 - lch.L * 0.42));
    const remapped = oklchToRgba({ L: targetL, C: lch.C * 0.4, h: lch.h, alpha: color.a });
    return ensureContrast(remapped, effectiveBackdrop, WCAG_AA_NORMAL);
  }

  // Chromatic text (links, colored labels, syntax tokens): keep hue, soften glare, guarantee AA.
  const targetL = Math.max(0.68, Math.min(0.86, 1 - lch.L * 0.35));
  const remapped = oklchToRgba({
    L: targetL,
    C: Math.min(lch.C * 0.88, 0.17),
    h: lch.h,
    alpha: color.a,
  });
  return ensureContrast(remapped, effectiveBackdrop, WCAG_AA_NORMAL);
}

/**
 * Memoized string-in / string-out color transformation helper.
 * Returns null if the input color cannot be parsed safely.
 */
export function transformColorString(
  rawColor: string,
  role: ColorRole,
  palette: ThemePalette,
  backdrop?: RgbaColor,
): string | null {
  const cacheKey = `${palette.id}|${palette.base}|${palette.text}|${role}|${backdrop ? rgbaToHex(backdrop) : ''}|${rawColor}`;
  const cached = transformCache.get(cacheKey);
  if (cached !== undefined) return cached;

  const parsed = parseColor(rawColor);
  if (!parsed) return null;

  const transformed = transformColor(parsed, role, palette, backdrop);
  const result = rgbaToCss(transformed);
  cacheSet(cacheKey, result);
  return result;
}
