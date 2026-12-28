import { transformShadowValue } from '../shared/color/gradient';
import { transformColorString, type ColorRole } from '../shared/color/transform';
import type { ThemePalette } from '../shared/types';
import { isSafeCustomPropertyName, sanitizeCssValue } from './sanitize';

const MAX_OVERRIDDEN_VARS = 160;

/**
 * Pure heuristic mapping CSS custom property names to semantic dark-mode roles.
 * Returns null for unrelated variables (spacing, fonts, radii, z-index, SP Noctra tokens).
 */
export function inferVarRole(varName: string): ColorRole | 'shadow' | null {
  const lower = varName.toLowerCase();
  if (lower.startsWith('--spn-') || lower.startsWith('--sp-noctra-')) return null;

  if (/(^|[-_])(shadow|elevation)([-_]|$)/.test(lower)) return 'shadow';
  if (
    /(^|[-_])(elevated|modal|dialog|popover|dropdown|tooltip|menu|toast|overlay)([-_]|$)/.test(
      lower,
    )
  ) {
    return 'elevated';
  }
  if (
    /(^|[-_])(surface|card|panel|paper|header|sidebar|nav|footer|toolbar|sheet)([-_]|$)/.test(lower)
  ) {
    return 'surface';
  }
  if (/(^|[-_])(border|divider|line|outline|stroke|separator|ring)([-_]|$)/.test(lower)) {
    return 'border';
  }
  if (/(^|[-_])(bg|background|canvas|backdrop|page|base)([-_]|$)/.test(lower)) {
    return 'background';
  }
  if (/(^|[-_])(link|accent|primary|brand|focus)([-_]|$)/.test(lower)) {
    return 'accent';
  }
  if (
    /(^|[-_])(text|fg|foreground|ink|heading|title|body-color|muted|secondary|placeholder|caption|label)([-_]|$)/.test(
      lower,
    )
  ) {
    return 'text';
  }
  return null;
}

/**
 * Collects declared custom properties from `:root`, `html`, and `body` across accessible stylesheets
 * plus inline styles. Cross-origin stylesheets are skipped safely.
 */
export function collectRootCssVariables(doc: Document = document): Map<string, string> {
  const vars = new Map<string, string>();
  const win = doc.defaultView ?? window;

  const addVar = (name: string, value: string) => {
    if (vars.size >= MAX_OVERRIDDEN_VARS * 2) return;
    if (!isSafeCustomPropertyName(name)) return;
    if (inferVarRole(name) === null) return;
    const clean = sanitizeCssValue(value);
    if (!clean) return;
    vars.set(name, clean);
  };

  try {
    for (const sheet of Array.from(doc.styleSheets)) {
      if (sheet.ownerNode instanceof Element && sheet.ownerNode.hasAttribute('data-sp-noctra')) {
        continue;
      }
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }

      for (let i = 0; i < Math.min(rules.length, 400); i += 1) {
        const rule = rules[i];
        if (typeof CSSStyleRule === 'undefined' || !(rule instanceof CSSStyleRule)) continue;
        const sel = rule.selectorText.trim();
        if (!/(^|,)\s*(:root|html|body)\s*(,|$)/.test(sel)) continue;

        for (let j = 0; j < rule.style.length; j += 1) {
          const prop = rule.style[j];
          if (prop && prop.startsWith('--')) {
            addVar(prop, rule.style.getPropertyValue(prop));
          }
        }
      }
    }
  } catch {
    // Ignore unexpected CSSOM access issues.
  }

  for (const el of [doc.documentElement, doc.body]) {
    if (!el) continue;
    try {
      const style = el.style;
      for (let i = 0; i < style.length; i += 1) {
        const prop = style[i];
        if (prop && prop.startsWith('--')) {
          addVar(prop, win.getComputedStyle(el).getPropertyValue(prop));
        }
      }
    } catch {
      // Ignore inline style errors.
    }
  }

  return vars;
}

/**
 * Generates a scoped CSS block overriding discovered site CSS custom properties.
 * Returns empty string if no safe convertible variables are found.
 */
export function buildCssVarOverrideCss(
  vars: Map<string, string>,
  palette: ThemePalette,
  scopeSelector: string,
): string {
  const declarations: string[] = [];

  for (const [name, rawValue] of vars) {
    if (declarations.length >= MAX_OVERRIDDEN_VARS) break;
    if (!isSafeCustomPropertyName(name)) continue;

    const role = inferVarRole(name);
    if (!role) continue;

    if (role === 'shadow') {
      const transformed = transformShadowValue(rawValue, 'box');
      const safe = sanitizeCssValue(transformed);
      if (safe && safe !== rawValue) {
        declarations.push(`    ${name}: ${safe};`);
      }
      continue;
    }

    // Skip unresolved var() references so we don't break variable dependency chains.
    if (rawValue.includes('var(')) continue;

    const transformed = transformColorString(rawValue, role, palette);
    const safe = transformed ? sanitizeCssValue(transformed) : null;
    if (safe) {
      declarations.push(`    ${name}: ${safe};`);
    }
  }

  if (declarations.length === 0) return '';

  return [
    '@media not print {',
    '  @media not (forced-colors: active) {',
    `    ${scopeSelector} {`,
    ...declarations,
    '    }',
    '  }',
    '}',
  ].join('\n');
}
