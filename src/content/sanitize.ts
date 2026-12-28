import { parseColor } from '../shared/color/parse';

const SAFE_CUSTOM_PROP_PATTERN = /^--[a-zA-Z0-9_-]{1,80}$/;
const UNSAFE_CSS_VALUE_PATTERN =
  /[;{}<>\\]|expression\s*\(|javascript:|vbscript:|@import|behavior\s*:/i;

/**
 * Escapes an identifier for safe use inside a CSS selector.
 * Uses native CSS.escape when available, with a strict fallback for non-DOM contexts.
 */
export function escapeCssIdent(ident: string): string {
  if (!ident || typeof ident !== 'string') return '';
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(ident);
  }
  return ident.replace(/[^a-zA-Z0-9_-]/g, (ch) => `\\${ch}`);
}

/**
 * Strictly validates CSS custom property names before generating override rules.
 */
export function isSafeCustomPropertyName(name: string): boolean {
  return typeof name === 'string' && SAFE_CUSTOM_PROP_PATTERN.test(name);
}

/**
 * Rejects CSS values containing control/breakout characters or dangerous constructs
 * (`;`, `{`, `}`, `<`, `>`, `\`, `javascript:`, `@import`, `expression()`).
 */
export function sanitizeCssValue(value: string): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 512) return null;
  if (UNSAFE_CSS_VALUE_PATTERN.test(trimmed)) return null;
  return trimmed;
}

/**
 * Validates that a value is a safe, parseable CSS color string.
 */
export function sanitizeCssColorValue(value: string): string | null {
  const safe = sanitizeCssValue(value);
  if (!safe) return null;
  return parseColor(safe) ? safe : null;
}

/**
 * Ensures any attribute marker written by SP Noctra stays in a strict safe token format.
 */
export function isSafeMarkerValue(value: string): boolean {
  return typeof value === 'string' && /^[a-z0-9_-]{1,32}$/.test(value);
}
