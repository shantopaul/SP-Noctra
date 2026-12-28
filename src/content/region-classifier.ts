import { getRelativeLuminance } from '../shared/color/contrast';
import { compositeOver } from '../shared/color/convert';
import { parseColor } from '../shared/color/parse';
import type { RgbaColor } from '../shared/types';
import { DARK_LUM_THRESHOLD, LIGHT_LUM_THRESHOLD } from './detector';

export const REGION_ATTR = 'data-sp-noctra-region';

export type RegionPolarity = 'light' | 'dark' | 'inherit';

const REGION_QUERY =
  'header, nav, main, article, section, aside, footer, [role="banner"], [role="main"], [role="navigation"], [role="contentinfo"], [role="complementary"], [role="dialog"]';

/**
 * Pure helper classifying a single region background color relative to its parent backdrop.
 */
export function classifyRegionLuminance(
  ownBackground: RgbaColor | null,
  parentBackdrop: RgbaColor,
): RegionPolarity {
  if (!ownBackground || ownBackground.a < 0.12) {
    return 'inherit';
  }
  const effective =
    ownBackground.a < 0.99 ? compositeOver(ownBackground, parentBackdrop) : ownBackground;
  const lum = getRelativeLuminance(effective);
  if (lum >= LIGHT_LUM_THRESHOLD) return 'light';
  if (lum <= DARK_LUM_THRESHOLD) return 'dark';
  return 'inherit';
}

function resolveEffectiveBackdrop(el: Element, win: Window): RgbaColor {
  let cursor: Element | null = el.parentElement;
  while (cursor) {
    const parsed = parseColor(win.getComputedStyle(cursor).backgroundColor);
    if (parsed && parsed.a >= 0.9) return parsed;
    cursor = cursor.parentElement;
  }
  return { r: 255, g: 255, b: 255, a: 1 };
}

/**
 * Evaluates sections on a `mixed` page and marks each region with `data-sp-noctra-region`
 * (`light` or `dark`).
 * - Already-dark sections are marked `dark` so stylesheets leave them completely untouched.
 * - Light sections (including light cards nested inside a dark section) are marked `light`.
 */
export function markMixedRegions(doc: Document = document): {
  lightCount: number;
  darkCount: number;
} {
  const win = doc.defaultView ?? window;
  const regions = doc.querySelectorAll(REGION_QUERY);
  let lightCount = 0;
  let darkCount = 0;

  const limit = Math.min(regions.length, 150);
  for (let i = 0; i < limit; i += 1) {
    const el = regions[i];
    if (!el || el.hasAttribute('data-sp-noctra')) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 32 || rect.height < 24) continue;

    const style = win.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') continue;

    const ownBg = parseColor(style.backgroundColor);
    const parentBg = resolveEffectiveBackdrop(el, win);
    const polarity = classifyRegionLuminance(ownBg, parentBg);

    if (polarity === 'inherit') continue;

    // Avoid redundant marker when direct ancestor already carries the exact same polarity.
    const parentMarked = el.parentElement?.closest(`[${REGION_ATTR}]`);
    if (parentMarked?.getAttribute(REGION_ATTR) === polarity) continue;

    el.setAttribute(REGION_ATTR, polarity);
    if (polarity === 'light') lightCount += 1;
    else darkCount += 1;
  }

  return { lightCount, darkCount };
}

/**
 * Removes all SP Noctra region classification markers cleanly during teardown/toggle-off.
 */
export function clearRegionMarkers(doc: Document = document): void {
  const marked = doc.querySelectorAll(`[${REGION_ATTR}]`);
  for (const el of Array.from(marked)) {
    el.removeAttribute(REGION_ATTR);
  }
}
