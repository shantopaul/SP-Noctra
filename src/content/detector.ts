import { getRelativeLuminance } from '../shared/color/contrast';
import { compositeOver } from '../shared/color/convert';
import { parseColor } from '../shared/color/parse';
import type { DetectionResult, DetectionSignals, RgbaColor } from '../shared/types';

/**
 * WCAG relative luminance thresholds (0 = pure black, 1 = pure white).
 * - Above LIGHT_LUM_THRESHOLD: clearly light surface.
 * - Below DARK_LUM_THRESHOLD: clearly dark surface.
 * - Between: neutral mid-tone (evaluated alongside text and native signals).
 */
export const LIGHT_LUM_THRESHOLD = 0.5;
export const DARK_LUM_THRESHOLD = 0.22;

/**
 * Minimum visible viewport area ratio of the minority polarity required to classify a page as `mixed`
 * (for example, a dark header/sidebar covering >= 14% of visible region area on a light page,
 * or bright light cards covering >= 14% on a dark page).
 */
export const MIXED_MINOR_RATIO = 0.14;

/** Confidence below this threshold triggers conservative transformation mode. */
export const LOW_CONFIDENCE_THRESHOLD = 0.58;

const WHITE_BG: RgbaColor = { r: 255, g: 255, b: 255, a: 1 };

const DARK_CLASS_TOKENS = [
  'dark',
  'dark-mode',
  'darkmode',
  'theme-dark',
  'dark-theme',
  'night-mode',
  'night',
  'is-dark',
];

const LIGHT_CLASS_TOKENS = [
  'light',
  'light-mode',
  'lightmode',
  'theme-light',
  'light-theme',
  'day-mode',
  'is-light',
];

const THEME_ATTR_NAMES = [
  'data-theme',
  'data-bs-theme',
  'data-color-mode',
  'data-color-scheme',
  'data-mode',
  'data-ui-theme',
  'data-appearance',
];

const REGION_SELECTORS =
  'header, nav, main, article, aside, footer, section, [role="banner"], [role="main"], [role="navigation"], [role="contentinfo"], [role="complementary"]';

/**
 * Pure multi-signal classification engine (zero DOM dependencies — directly unit-testable).
 */
export function classifyFromSignals(signals: DetectionSignals): DetectionResult {
  let lightScore = 0;
  let darkScore = 0;
  let totalWeight = 0;

  const addSignal = (side: 'light' | 'dark', weight: number) => {
    totalWeight += weight;
    if (side === 'light') lightScore += weight;
    else darkScore += weight;
  };

  // 1. Primary visible area-weighted background luminance (strongest signal).
  if (signals.weightedAreaLum !== null) {
    if (signals.weightedAreaLum >= LIGHT_LUM_THRESHOLD) {
      addSignal('light', 0.42);
    } else if (signals.weightedAreaLum <= DARK_LUM_THRESHOLD) {
      addSignal('dark', 0.42);
    } else {
      const midBias =
        (signals.weightedAreaLum - DARK_LUM_THRESHOLD) / (LIGHT_LUM_THRESHOLD - DARK_LUM_THRESHOLD);
      lightScore += 0.24 * midBias;
      darkScore += 0.24 * (1 - midBias);
      totalWeight += 0.24;
    }
  }

  // 2. Root html & body computed backgrounds.
  const rootLum = signals.bodyBackgroundLum ?? signals.rootBackgroundLum;
  if (rootLum !== null) {
    if (rootLum >= LIGHT_LUM_THRESHOLD) addSignal('light', 0.2);
    else if (rootLum <= DARK_LUM_THRESHOLD) addSignal('dark', 0.2);
    else totalWeight += 0.08;
  }

  // 3. Foreground text luminance relationship (light ink => dark theme, dark ink => light theme).
  if (signals.textLum !== null) {
    if (signals.textLum <= 0.28) addSignal('light', 0.16);
    else if (signals.textLum >= 0.55) addSignal('dark', 0.16);
  }

  // 4. Native CSS color-scheme & meta color-scheme signals.
  if (signals.colorScheme === 'dark') addSignal('dark', 0.14);
  else if (signals.colorScheme === 'light') addSignal('light', 0.08);

  if (signals.metaColorScheme === 'dark') addSignal('dark', 0.1);
  else if (signals.metaColorScheme === 'light') addSignal('light', 0.05);

  // 5. Explicit dark/light class or data-theme attributes on html/body.
  if (signals.hasDarkAttributeHint && !signals.hasLightAttributeHint) {
    addSignal('dark', 0.12);
  } else if (signals.hasLightAttributeHint && !signals.hasDarkAttributeHint) {
    addSignal('light', 0.08);
  }

  // 6. <meta name="theme-color"> luminance hint.
  if (signals.metaThemeColorLum !== null) {
    if (signals.metaThemeColorLum <= DARK_LUM_THRESHOLD) addSignal('dark', 0.06);
    else if (signals.metaThemeColorLum >= LIGHT_LUM_THRESHOLD) addSignal('light', 0.06);
  }

  // 7. Site explicitly declares prefers-color-scheme: dark rules while OS prefers dark.
  if (signals.respondsToPrefersDark) {
    addSignal('dark', 0.08);
  }

  // Mixed page check: substantial area of BOTH light and dark regions simultaneously.
  const isMixed =
    signals.lightAreaRatio >= MIXED_MINOR_RATIO && signals.darkAreaRatio >= MIXED_MINOR_RATIO;

  if (totalWeight <= 0) {
    return {
      classification: 'light',
      confidence: 0.3,
      lowConfidence: true,
      reason: 'Insufficient signals — conservative dark mode applied',
      signals,
    };
  }

  const normalizedLight = lightScore / totalWeight;
  const normalizedDark = darkScore / totalWeight;
  const dominance = Math.abs(normalizedLight - normalizedDark);

  if (isMixed) {
    const areaCoverage = Math.min(1, signals.lightAreaRatio + signals.darkAreaRatio);
    const confidence = Number(
      Math.min(0.92, Math.max(0.55, 0.55 + areaCoverage * 0.35)).toFixed(2),
    );
    return {
      classification: 'mixed',
      confidence,
      lowConfidence: confidence < LOW_CONFIDENCE_THRESHOLD,
      reason: 'Detected: Mixed — only light sections converted',
      signals,
    };
  }

  const classification = normalizedDark > normalizedLight ? 'dark' : 'light';
  const confidence = Number(
    Math.min(0.99, Math.max(0.32, dominance * 0.72 + Math.min(totalWeight, 1) * 0.27)).toFixed(2),
  );
  const lowConfidence = confidence < LOW_CONFIDENCE_THRESHOLD;

  let reason: string;
  if (classification === 'dark') {
    reason = lowConfidence
      ? 'Detected: Likely dark — left untouched'
      : 'Already dark — left untouched';
  } else {
    reason = lowConfidence
      ? 'Detected: Low confidence — conservative dark applied'
      : 'Detected: Light — premium dark applied';
  }

  return {
    classification,
    confidence,
    lowConfidence,
    reason,
    signals,
  };
}

function parseColorSchemeToken(raw: string | null | undefined): 'light' | 'dark' | 'both' | null {
  if (!raw) return null;
  const lower = raw.toLowerCase();
  const hasDark = /\bdark\b/.test(lower);
  const hasLight = /\blight\b/.test(lower);
  if (hasDark && hasLight) return 'both';
  if (hasDark) return 'dark';
  if (hasLight) return 'light';
  return null;
}

function inspectAttributeHints(
  root: Element,
  body: Element | null,
): {
  hasDark: boolean;
  hasLight: boolean;
} {
  let hasDark = false;
  let hasLight = false;
  const targets = body ? [root, body] : [root];

  for (const el of targets) {
    for (const token of Array.from(el.classList)) {
      const lower = token.toLowerCase();
      if (DARK_CLASS_TOKENS.includes(lower)) hasDark = true;
      if (LIGHT_CLASS_TOKENS.includes(lower)) hasLight = true;
    }

    for (const attr of THEME_ATTR_NAMES) {
      const val = el.getAttribute(attr)?.toLowerCase() ?? '';
      if (!val) continue;
      if (val.includes('dark') || val.includes('night') || val.includes('dim')) {
        hasDark = true;
      } else if (val.includes('light') || val.includes('day')) {
        hasLight = true;
      }
    }
  }

  return { hasDark, hasLight };
}

function checkRespondsToPrefersDark(doc: Document): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  if (!window.matchMedia('(prefers-color-scheme: dark)').matches) return false;

  try {
    for (const sheet of Array.from(doc.styleSheets)) {
      // Skip extension-injected stylesheets.
      if (sheet.ownerNode instanceof Element && sheet.ownerNode.hasAttribute('data-sp-noctra')) {
        continue;
      }
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        // Cross-origin stylesheet cannot be inspected safely.
        continue;
      }
      for (let i = 0; i < Math.min(rules.length, 150); i += 1) {
        const rule = rules[i];
        if (
          typeof CSSMediaRule !== 'undefined' &&
          rule instanceof CSSMediaRule &&
          rule.conditionText.includes('prefers-color-scheme') &&
          rule.conditionText.includes('dark')
        ) {
          return true;
        }
      }
    }
  } catch {
    return false;
  }
  return false;
}

function sampleTextLuminance(doc: Document, win: Window): number | null {
  const candidates = doc.querySelectorAll('main p, article p, p, h1, h2, li');
  const maxSamples = Math.min(candidates.length, 18);
  let weightedSum = 0;
  let weightTotal = 0;

  for (let i = 0; i < maxSamples; i += 1) {
    const el = candidates[i];
    if (!el || el.hasAttribute('data-sp-noctra')) continue;
    const text = el.textContent?.trim();
    if (!text || text.length < 3) continue;

    const style = win.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    const parsed = parseColor(style.color);
    if (!parsed || parsed.a < 0.25) continue;

    const weight = Math.min(text.length, 120);
    weightedSum += getRelativeLuminance(parsed) * weight;
    weightTotal += weight;
  }

  return weightTotal > 0 ? weightedSum / weightTotal : null;
}

function getOpaqueBackgroundLuminance(
  el: Element,
  win: Window,
  fallbackBackdrop: RgbaColor,
): { lum: number; hasExplicitBg: boolean } {
  const parsed = parseColor(win.getComputedStyle(el).backgroundColor);
  if (!parsed || parsed.a < 0.08) {
    return { lum: getRelativeLuminance(fallbackBackdrop), hasExplicitBg: false };
  }
  const effective = parsed.a < 0.99 ? compositeOver(parsed, fallbackBackdrop) : parsed;
  return { lum: getRelativeLuminance(effective), hasExplicitBg: true };
}

/**
 * Inspects the live DOM and produces a weighted multi-signal DetectionResult.
 */
export function detectDocumentTheme(doc: Document = document): DetectionResult {
  const win = doc.defaultView ?? window;
  const root = doc.documentElement;
  const body = doc.body;

  const rootStyle = win.getComputedStyle(root);
  const rootBgParsed = parseColor(rootStyle.backgroundColor);
  const rootBgEffective =
    rootBgParsed && rootBgParsed.a >= 0.08 ? compositeOver(rootBgParsed, WHITE_BG) : WHITE_BG;
  const rootBackgroundLum =
    rootBgParsed && rootBgParsed.a >= 0.08 ? getRelativeLuminance(rootBgEffective) : null;

  const bodyBgParsed = body ? parseColor(win.getComputedStyle(body).backgroundColor) : null;
  const bodyBgEffective =
    bodyBgParsed && bodyBgParsed.a >= 0.08
      ? compositeOver(bodyBgParsed, rootBgEffective)
      : rootBgEffective;
  const bodyBackgroundLum =
    bodyBgParsed && bodyBgParsed.a >= 0.08 ? getRelativeLuminance(bodyBgEffective) : null;

  // Area-weighted visible region sampling (header, main, nav, aside, footer, sections).
  const vw = Math.max(1, win.innerWidth || 1280);
  const vh = Math.max(1, win.innerHeight || 720);
  const regions = doc.querySelectorAll(REGION_SELECTORS);

  let weightedLumSum = 0;
  let totalRegionArea = 0;
  let lightArea = 0;
  let darkArea = 0;

  const maxRegions = Math.min(regions.length, 40);
  for (let i = 0; i < maxRegions; i += 1) {
    const el = regions[i];
    if (!el || el.hasAttribute('data-sp-noctra')) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 28) continue;

    // Intersect with viewport to weight by actually visible area.
    const visW = Math.min(rect.right, vw) - Math.max(rect.left, 0);
    const visH = Math.min(rect.bottom, vh) - Math.max(rect.top, 0);
    if (visW <= 0 || visH <= 0) continue;

    const area = visW * visH;
    const style = win.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
      continue;
    }

    const { lum, hasExplicitBg } = getOpaqueBackgroundLuminance(el, win, bodyBgEffective);
    if (!hasExplicitBg) continue;

    weightedLumSum += lum * area;
    totalRegionArea += area;

    if (lum >= LIGHT_LUM_THRESHOLD) lightArea += area;
    else if (lum <= DARK_LUM_THRESHOLD) darkArea += area;
  }

  // Fallback to viewport canvas background when a minimal page has no explicit region fills.
  const canvasLum = bodyBackgroundLum ?? rootBackgroundLum;
  const weightedAreaLum = totalRegionArea > 0 ? weightedLumSum / totalRegionArea : canvasLum;

  let lightAreaRatio = totalRegionArea > 0 ? lightArea / totalRegionArea : 0;
  let darkAreaRatio = totalRegionArea > 0 ? darkArea / totalRegionArea : 0;

  // Include strong root/body contrast against visible regions (e.g., dark header + white body).
  if (canvasLum !== null && totalRegionArea > 0) {
    const viewportArea = vw * vh;
    const uncoveredArea = Math.max(0, viewportArea - totalRegionArea);
    if (uncoveredArea > viewportArea * 0.2) {
      const denom = totalRegionArea + uncoveredArea;
      if (canvasLum >= LIGHT_LUM_THRESHOLD) lightAreaRatio = (lightArea + uncoveredArea) / denom;
      else if (canvasLum <= DARK_LUM_THRESHOLD) darkAreaRatio = (darkArea + uncoveredArea) / denom;
    }
  }

  const metaColorSchemeEl = doc.querySelector('meta[name="color-scheme"]');
  const metaThemeEl = doc.querySelector('meta[name="theme-color"]');
  const metaThemeParsed = metaThemeEl
    ? parseColor(metaThemeEl.getAttribute('content') ?? '')
    : null;

  const { hasDark, hasLight } = inspectAttributeHints(root, body);

  const signals: DetectionSignals = {
    rootBackgroundLum,
    bodyBackgroundLum,
    weightedAreaLum,
    lightAreaRatio: Number(Math.min(1, lightAreaRatio).toFixed(3)),
    darkAreaRatio: Number(Math.min(1, darkAreaRatio).toFixed(3)),
    textLum: sampleTextLuminance(doc, win),
    colorScheme: parseColorSchemeToken(rootStyle.colorScheme),
    metaColorScheme: parseColorSchemeToken(metaColorSchemeEl?.getAttribute('content')),
    metaThemeColorLum: metaThemeParsed ? getRelativeLuminance(metaThemeParsed) : null,
    hasDarkAttributeHint: hasDark,
    hasLightAttributeHint: hasLight,
    respondsToPrefersDark: checkRespondsToPrefersDark(doc),
  };

  return classifyFromSignals(signals);
}
