import type { ThemePalette } from '../types';
import { rgbaToCss } from './convert';
import { parseColor, splitTopLevelCommas } from './parse';
import { transformColor } from './transform';

const GRADIENT_PATTERN =
  /\b((?:repeating-)?(?:linear|radial|conic)-gradient)\(([^()]*(?:\([^()]*\)[^()]*)*)\)/gi;

function isDirectionOrConfigToken(token: string): boolean {
  const lower = token.trim().toLowerCase();
  return (
    lower.startsWith('to ') ||
    lower.startsWith('from ') ||
    lower.startsWith('at ') ||
    lower.startsWith('circle') ||
    lower.startsWith('ellipse') ||
    lower.startsWith('in ') ||
    /^-?\d+(\.\d+)?(deg|rad|grad|turn)$/.test(lower)
  );
}

function transformGradientStop(stop: string, palette: ThemePalette): string {
  const trimmed = stop.trim();
  if (!trimmed || isDirectionOrConfigToken(trimmed)) return stop;

  // Match color prefix either as a function call (rgb/hsl/oklch/color-mix) or single token (#hex / name).
  const fnMatch = /^([a-z-]+\([^()]*\))([\s\S]*)$/i.exec(trimmed);
  if (fnMatch) {
    const parsed = parseColor(fnMatch[1]!);
    if (!parsed) return stop;
    const next = transformColor(parsed, 'surface', palette);
    return `${rgbaToCss(next)}${fnMatch[2] ?? ''}`;
  }

  const spaceIdx = trimmed.search(/\s/);
  const colorToken = spaceIdx === -1 ? trimmed : trimmed.slice(0, spaceIdx);
  const rest = spaceIdx === -1 ? '' : trimmed.slice(spaceIdx);
  const parsed = parseColor(colorToken);
  if (!parsed) return stop;
  const next = transformColor(parsed, 'surface', palette);
  return `${rgbaToCss(next)}${rest}`;
}

/**
 * Transforms every color stop in CSS gradients while preserving direction, angles, and positions.
 */
export function transformGradientValue(value: string, palette: ThemePalette): string {
  if (!value || !value.includes('gradient(')) return value;

  return value.replace(GRADIENT_PATTERN, (_match, fnName: string, inner: string) => {
    const parts = splitTopLevelCommas(inner);
    const transformedParts = parts.map((part) => transformGradientStop(part, palette));
    return `${fnName}(${transformedParts.join(', ')})`;
  });
}

/**
 * Transforms box-shadow / text-shadow color components into dark-mode appropriate shadows.
 * Softens harsh bright/light-mode shadows into subtle dark depth shadows.
 */
export function transformShadowValue(value: string, kind: 'box' | 'text' = 'box'): string {
  if (!value || value.trim().toLowerCase() === 'none') return value;

  const layers = splitTopLevelCommas(value);
  const transformed = layers.map((layer) => {
    const trimmed = layer.trim();
    if (!trimmed) return layer;

    // Replace function-form colors (rgb/rgba/hsl/oklch) inside shadow declaration.
    const replacedFn = trimmed.replace(
      /\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\([^()]*\)/gi,
      (colorStr) => {
        const parsed = parseColor(colorStr);
        if (!parsed) return colorStr;
        const alpha =
          kind === 'box'
            ? Math.min(0.68, Math.max(0.28, parsed.a * 1.6))
            : Math.min(0.75, Math.max(0.35, parsed.a));
        return `rgba(0, 0, 0, ${Number(alpha.toFixed(2))})`;
      },
    );

    if (replacedFn !== trimmed) return replacedFn;

    // Replace hex or trailing named color token.
    return trimmed.replace(/#[0-9a-f]{3,8}\b/gi, () =>
      kind === 'box' ? 'rgba(0, 0, 0, 0.45)' : 'rgba(0, 0, 0, 0.6)',
    );
  });

  return transformed.join(', ');
}
