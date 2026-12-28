import type { ThemePalette } from '../shared/types';
import { clamp01 } from '../shared/color/convert';
import { REGION_ATTR } from './region-classifier';

export type TransformMode = 'full' | 'mixed' | 'conservative';

export const ACTIVE_ATTR = 'data-sp-noctra-active';
export const LOGO_ATTR = 'data-sp-noctra-logo';
export const BG_IMAGE_ATTR = 'data-sp-noctra-has-bg';
export const BG_SCRIM_ATTR = 'data-sp-noctra-bg-scrim';
export const QR_ATTR = 'data-sp-noctra-qr';

export interface StyleGenerationOptions {
  mode: TransformMode;
  palette: ThemePalette;
  dimMediaPercent: number;
}

/**
 * Generates the complete layered SP Noctra stylesheet for a page.
 *
 * Guarantees:
 * - Zero `filter: invert(...)` anywhere.
 * - Zero `filter` on `html` or `body` (preserves position: fixed & stacking contexts).
 * - Wrapped in `@media not print` and `@media not (forced-colors: active)`.
 * - Explicit attribute scoping keeps specificity predictable without blind `!important` spraying.
 */
export function generateThemeCss(options: StyleGenerationOptions): string {
  const { mode, palette, dimMediaPercent } = options;
  const mediaBrightness = Number(
    clamp01(1 - Math.max(0, Math.min(30, dimMediaPercent)) / 100).toFixed(2),
  );
  const rootSel = `html[${ACTIVE_ATTR}="${mode}"]`;
  const scopePrefix = mode === 'mixed' ? `${rootSel} [${REGION_ATTR}="light"]` : `${rootSel} body`;

  const lines: string[] = [
    '@media not print {',
    '  @media not (forced-colors: active) {',
    `    ${rootSel} {`,
    `      --spn-base: ${palette.base};`,
    `      --spn-surface: ${palette.surface};`,
    `      --spn-elevated: ${palette.elevated};`,
    `      --spn-border: ${palette.border};`,
    `      --spn-text: ${palette.text};`,
    `      --spn-secondary: ${palette.secondary};`,
    `      --spn-muted: ${palette.muted};`,
    `      --spn-accent: ${palette.accent};`,
    `      --spn-success: ${palette.success};`,
    `      --spn-warning: ${palette.warning};`,
    `      --spn-danger: ${palette.danger};`,
    `      --spn-shadow: ${palette.shadow};`,
    `      --spn-media-dim: ${mediaBrightness};`,
    '      color-scheme: dark;',
    '      background-color: var(--spn-base);',
    '      color: var(--spn-text);',
    '      scrollbar-color: var(--spn-border) var(--spn-base);',
    '      scrollbar-width: thin;',
    '    }',
    '',
    `    ${rootSel} body {`,
    '      background-color: var(--spn-base);',
    '      color: var(--spn-text);',
    '    }',
    '',
    `    ${rootSel} ::selection {`,
    `      background-color: color-mix(in srgb, var(--spn-accent) 32%, transparent);`,
    '      color: var(--spn-text);',
    '    }',
    '',
    `    ${rootSel} :focus-visible {`,
    '      outline: 2px solid var(--spn-accent);',
    '      outline-offset: 2px;',
    '    }',
  ];

  // Media protection & optional night-time brightness dimming (individual media elements only!).
  if (dimMediaPercent > 0) {
    lines.push(
      '',
      `    ${rootSel} :is(img, video, picture > img):not([${QR_ATTR}="plate"]):not([${LOGO_ATTR}="plate"]) {`,
      '      filter: brightness(var(--spn-media-dim));',
      '      transition: filter 140ms ease;',
      '    }',
      `    ${rootSel} :is(img, video, picture > img):hover {`,
      '      filter: brightness(1);',
      '    }',
      '    @media (prefers-reduced-motion: reduce) {',
      `      ${rootSel} :is(img, video, picture > img) {`,
      '        transition: none;',
      '      }',
      '    }',
    );
  }

  // Monochrome dark logo rescue & QR/barcode scan protection & background-image scrim.
  lines.push(
    '',
    `    ${rootSel} [${LOGO_ATTR}="plate"] {`,
    '      background-color: rgba(240, 244, 248, 0.92);',
    '      border-radius: 6px;',
    '      padding: 2px 4px;',
    '    }',
    `    ${rootSel} [${LOGO_ATTR}="glyph"] {`,
    '      color: var(--spn-text);',
    '      fill: currentColor;',
    '    }',
    `    ${rootSel} [${QR_ATTR}="plate"] {`,
    '      background-color: #ffffff;',
    '      padding: 6px;',
    '      border-radius: 6px;',
    '      filter: none;',
    '    }',
    `    ${rootSel} [${BG_SCRIM_ATTR}="true"] {`,
    '      position: relative;',
    '      background-image: linear-gradient(rgba(11, 15, 20, 0.56), rgba(11, 15, 20, 0.56));',
    '      background-blend-mode: darken;',
    '    }',
  );

  // Slim dark scrollbars (WebKit/Blink).
  lines.push(
    '',
    `    ${rootSel} ::-webkit-scrollbar {`,
    '      width: 10px;',
    '      height: 10px;',
    '    }',
    `    ${rootSel} ::-webkit-scrollbar-track {`,
    '      background: var(--spn-base);',
    '    }',
    `    ${rootSel} ::-webkit-scrollbar-thumb {`,
    '      background: var(--spn-border);',
    '      border: 2px solid var(--spn-base);',
    '      border-radius: 999px;',
    '    }',
    `    ${rootSel} ::-webkit-scrollbar-thumb:hover {`,
    '      background: var(--spn-muted);',
    '    }',
  );

  // Conservative mode stops after root canvas, focus, scrollbars, and media guards.
  if (mode === 'conservative') {
    lines.push(
      '',
      `    ${rootSel} :is(h1, h2, h3, h4, h5, h6, p, li, td, th, label) {`,
      '      color: var(--spn-text);',
      '    }',
      `    ${rootSel} a {`,
      '      color: var(--spn-accent);',
      '    }',
      '  }',
      '}',
      '@media print {',
      `  ${rootSel} { color-scheme: light; }`,
      '}',
    );
    return lines.join('\n');
  }

  // Full & Mixed layered surface, typography, links, forms, buttons, tables, code, overlays.
  const targetRoot = mode === 'mixed' ? `${scopePrefix}` : `${rootSel}`;
  lines.push(
    '',
    `    ${scopePrefix}:not([${BG_IMAGE_ATTR}="true"]) {`,
    `      background-color: ${mode === 'mixed' ? 'var(--spn-surface)' : 'var(--spn-base)'};`,
    '      color: var(--spn-text);',
    '    }',
    `    ${mode === 'mixed' ? scopePrefix : rootSel} :is(main, article, section, aside, header, footer, nav):not([${REGION_ATTR}="dark"]):not([${BG_IMAGE_ATTR}="true"]) {`,
    '      border-color: var(--spn-border);',
    '    }',
    `    ${targetRoot} :is(h1, h2, h3, h4, h5, h6) {`,
    '      color: var(--spn-text);',
    '    }',
    `    ${targetRoot} :is(p, li, dd, dt, blockquote, figcaption) {`,
    '      color: var(--spn-text);',
    '    }',
    `    ${targetRoot} :is(small, caption, time) {`,
    '      color: var(--spn-muted);',
    '    }',
    `    ${targetRoot} :is(hr, fieldset) {`,
    '      border-color: var(--spn-border);',
    '    }',
    '',
    '    /* Links */',
    `    ${targetRoot} a:link {`,
    '      color: var(--spn-accent);',
    '    }',
    `    ${targetRoot} a:visited {`,
    '      color: color-mix(in srgb, var(--spn-accent) 78%, #c084fc);',
    '    }',
    `    ${targetRoot} a:hover, ${targetRoot} a:active {`,
    '      color: color-mix(in srgb, var(--spn-accent) 85%, #ffffff);',
    '    }',
    '',
    '    /* Forms & native controls */',
    `    ${targetRoot} :is(input, textarea, select) {`,
    '      color-scheme: dark;',
    '      background-color: var(--spn-surface);',
    '      color: var(--spn-text);',
    '      border-color: var(--spn-border);',
    '    }',
    `    ${targetRoot} :is(input, textarea)::placeholder {`,
    '      color: var(--spn-muted);',
    '    }',
    `    ${targetRoot} :is(option, optgroup) {`,
    '      background-color: var(--spn-elevated);',
    '      color: var(--spn-text);',
    '    }',
    `    ${targetRoot} :is(input, textarea, select):disabled {`,
    '      opacity: 0.6;',
    '      color: var(--spn-muted);',
    '    }',
    `    ${targetRoot} :is(input, textarea, select):user-invalid {`,
    '      border-color: var(--spn-danger);',
    '    }',
    `    ${targetRoot} input:-webkit-autofill {`,
    '      -webkit-text-fill-color: var(--spn-text);',
    '      -webkit-box-shadow: 0 0 0 1000px var(--spn-surface) inset;',
    '      caret-color: var(--spn-text);',
    '    }',
    '',
    '    /* Buttons */',
    `    ${targetRoot} button:disabled, ${targetRoot} [role="button"][aria-disabled="true"] {`,
    '      opacity: 0.58;',
    '      cursor: not-allowed;',
    '    }',
    '',
    '    /* Tables */',
    `    ${targetRoot} table {`,
    '      border-color: var(--spn-border);',
    '      color: var(--spn-text);',
    '    }',
    `    ${targetRoot} :is(th, td) {`,
    '      border-color: var(--spn-border);',
    '    }',
    `    ${targetRoot} thead th {`,
    '      background-color: var(--spn-elevated);',
    '      color: var(--spn-text);',
    '    }',
    `    ${targetRoot} tbody tr:nth-child(even) {`,
    '      background-color: color-mix(in srgb, var(--spn-surface) 65%, transparent);',
    '    }',
    `    ${targetRoot} tbody tr:hover {`,
    '      background-color: var(--spn-elevated);',
    '    }',
    '',
    '    /* Code blocks */',
    `    ${targetRoot} :is(pre, code, kbd, samp) {`,
    '      background-color: var(--spn-elevated);',
    '      color: var(--spn-text);',
    '      border-color: var(--spn-border);',
    '    }',
    `    ${targetRoot} pre code {`,
    '      background-color: transparent;',
    '    }',
    '',
    '    /* Highlights & chart labels (preserves data fills) */',
    `    ${targetRoot} mark {`,
    '      background-color: color-mix(in srgb, var(--spn-warning) 28%, transparent);',
    '      color: var(--spn-text);',
    '      border-radius: 3px;',
    '    }',
    `    ${targetRoot} svg text {`,
    '      fill: var(--spn-secondary);',
    '    }',
    '',
    '    /* Modals, popovers, dialogs, tooltips, toasts, drawers */',
    `    ${targetRoot} :is(dialog, [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [role="tooltip"], [popover]) {`,
    '      background-color: var(--spn-elevated);',
    '      color: var(--spn-text);',
    '      border-color: var(--spn-border);',
    '      box-shadow: var(--spn-shadow);',
    '    }',
    '  }',
    '}',
    '',
    '@media print {',
    `  ${rootSel} {`,
    '    color-scheme: light;',
    '    background-color: #ffffff;',
    '    color: #000000;',
    '  }',
    '}',
  );

  return lines.join('\n');
}
