import { clamp01 } from '../shared/color/convert';
import type { ThemePalette } from '../shared/types';
import { isSensitiveIframeUrl } from '../shared/url';

const SHADOW_STYLE_ATTR = 'data-sp-noctra';
const SHADOW_STYLE_VAL = 'shadow';
const IFRAME_STYLE_ID = 'sp-noctra-iframe-style';

/**
 * Generates clean, reversible dark-mode CSS for open Shadow DOM roots and same-origin iframes.
 * Contains zero `invert()` and zero host-level CSS filters.
 */
export function generateShadowThemeCss(palette: ThemePalette, dimMediaPercent: number): string {
  const mediaBrightness = Number(
    clamp01(1 - Math.max(0, Math.min(30, dimMediaPercent)) / 100).toFixed(2),
  );

  const lines: string[] = [
    ':host {',
    `  --spn-base: ${palette.base};`,
    `  --spn-surface: ${palette.surface};`,
    `  --spn-elevated: ${palette.elevated};`,
    `  --spn-border: ${palette.border};`,
    `  --spn-text: ${palette.text};`,
    `  --spn-muted: ${palette.muted};`,
    `  --spn-accent: ${palette.accent};`,
    '  color-scheme: dark;',
    `  color: ${palette.text};`,
    '}',
    `:is(main, section, article, aside, header, footer, nav, div[role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"]) {`,
    `  border-color: ${palette.border};`,
    '}',
    `:is(h1, h2, h3, h4, h5, h6, p, li, label, span) {`,
    `  color: inherit;`,
    '}',
    `a:link { color: ${palette.accent}; }`,
    `:is(input, textarea, select) {`,
    '  color-scheme: dark;',
    `  background-color: ${palette.surface};`,
    `  color: ${palette.text};`,
    `  border-color: ${palette.border};`,
    '}',
    `:is(pre, code) {`,
    `  background-color: ${palette.elevated};`,
    `  color: ${palette.text};`,
    '}',
  ];

  if (dimMediaPercent > 0) {
    lines.push(
      `:is(img, video) { filter: brightness(${mediaBrightness}); transition: filter 140ms ease; }`,
      `:is(img, video):hover { filter: brightness(1); }`,
    );
  }

  return lines.join('\n');
}

export function generateIframeThemeCss(palette: ThemePalette, dimMediaPercent: number): string {
  return [
    '@media not print {',
    '  @media not (forced-colors: active) {',
    '    html, body {',
    `      background-color: ${palette.base};`,
    `      color: ${palette.text};`,
    '      color-scheme: dark;',
    '    }',
    generateShadowThemeCss(palette, dimMediaPercent),
    '  }',
    '}',
  ].join('\n');
}

export function isSafeIframeHref(href: string | undefined | null): boolean {
  if (!href) return true; // about:blank / srcdoc same-origin iframe
  return !isSensitiveIframeUrl(href);
}

/**
 * Manages open Shadow DOM roots (using adoptedStyleSheets when supported, with <style> fallback)
 * and same-origin iframes (skipping sensitive payment/CAPTCHA frames).
 * Closed shadow roots cannot be accessed by browser extensions (documented platform limit).
 */
export class ShadowIframeManager {
  private adoptedSheets = new Map<ShadowRoot, CSSStyleSheet>();
  private fallbackStyleRoots = new Set<ShadowRoot>();
  private styledIframes = new Set<Document>();
  private docAdoptedSheet: CSSStyleSheet | null = null;
  private supportsConstructable: boolean;

  constructor() {
    this.supportsConstructable =
      typeof CSSStyleSheet !== 'undefined' &&
      typeof CSSStyleSheet.prototype.replaceSync === 'function' &&
      'adoptedStyleSheets' in Document.prototype;
  }

  /**
   * Ensures a document-level adoptedStyleSheet is synchronized when the page uses adoptedStyleSheets.
   */
  public syncDocumentConstructableSheet(doc: Document, css: string): void {
    if (!this.supportsConstructable) return;
    try {
      const sheetList = doc.adoptedStyleSheets;
      if (!sheetList || sheetList.length === 0) return;
      if (!this.docAdoptedSheet) {
        this.docAdoptedSheet = new CSSStyleSheet();
      }
      this.docAdoptedSheet.replaceSync(css);
      if (!sheetList.includes(this.docAdoptedSheet)) {
        doc.adoptedStyleSheets = [...sheetList, this.docAdoptedSheet];
      }
    } catch {
      // Ignore immutable or restricted stylesheet arrays.
    }
  }

  /**
   * Scans `root` for open shadow hosts and same-origin iframes, applying the active theme.
   */
  public apply(root: ParentNode, palette: ThemePalette, dimMediaPercent: number): void {
    const shadowCss = generateShadowThemeCss(palette, dimMediaPercent);
    const iframeCss = generateIframeThemeCss(palette, dimMediaPercent);

    this.scanSubtree(root, shadowCss, iframeCss, 0);
  }

  private scanSubtree(root: ParentNode, shadowCss: string, iframeCss: string, depth: number): void {
    if (depth > 4) return;
    const elements = root.querySelectorAll('*');
    const limit = Math.min(elements.length, 400);

    for (let i = 0; i < limit; i += 1) {
      const el = elements[i];
      if (!el) continue;

      // Open Shadow DOM root (closed roots return null and cannot be styled externally).
      if (el.shadowRoot) {
        this.themeShadowRoot(el.shadowRoot, shadowCss);
        this.scanSubtree(el.shadowRoot, shadowCss, iframeCss, depth + 1);
      }

      // Same-origin iframes (cross-origin frames are handled by all_frames content script injection).
      if (el.tagName === 'IFRAME') {
        this.themeSameOriginIframe(el as HTMLIFrameElement, iframeCss, shadowCss, depth + 1);
      }
    }
  }

  private themeShadowRoot(shadowRoot: ShadowRoot, css: string): void {
    if (this.supportsConstructable && 'adoptedStyleSheets' in shadowRoot) {
      try {
        let sheet = this.adoptedSheets.get(shadowRoot);
        if (!sheet) {
          sheet = new CSSStyleSheet();
          this.adoptedSheets.set(shadowRoot, sheet);
        }
        sheet.replaceSync(css);
        if (!shadowRoot.adoptedStyleSheets.includes(sheet)) {
          shadowRoot.adoptedStyleSheets = [...shadowRoot.adoptedStyleSheets, sheet];
        }
        return;
      } catch {
        // Fallback to <style> element injection if adoptedStyleSheets is restricted.
      }
    }

    let styleEl = shadowRoot.querySelector(
      `style[${SHADOW_STYLE_ATTR}="${SHADOW_STYLE_VAL}"]`,
    ) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.setAttribute(SHADOW_STYLE_ATTR, SHADOW_STYLE_VAL);
      shadowRoot.appendChild(styleEl);
    }
    styleEl.textContent = css;
    this.fallbackStyleRoots.add(shadowRoot);
  }

  private themeSameOriginIframe(
    iframe: HTMLIFrameElement,
    iframeCss: string,
    shadowCss: string,
    depth: number,
  ): void {
    const srcAttr = iframe.getAttribute('src');
    if (srcAttr && !isSafeIframeHref(srcAttr)) return;

    let frameDoc: Document | null = null;
    try {
      frameDoc = iframe.contentDocument;
    } catch {
      // Cross-origin frame — cannot inspect; handled by manifest all_frames where permitted.
      return;
    }
    if (!frameDoc || !frameDoc.documentElement) return;

    try {
      if (!isSafeIframeHref(frameDoc.location?.href)) return;
      let styleEl = frameDoc.getElementById(IFRAME_STYLE_ID) as HTMLStyleElement | null;
      if (!styleEl) {
        styleEl = frameDoc.createElement('style');
        styleEl.id = IFRAME_STYLE_ID;
        styleEl.setAttribute(SHADOW_STYLE_ATTR, 'iframe');
        (frameDoc.head ?? frameDoc.documentElement).appendChild(styleEl);
      }
      styleEl.textContent = iframeCss;
      this.styledIframes.add(frameDoc);
      this.scanSubtree(frameDoc, shadowCss, iframeCss, depth);
    } catch {
      // Frame may have navigated cross-origin mid-scan; skip safely.
    }
  }

  /**
   * Completely removes every shadow DOM sheet, constructable sheet, and iframe stylesheet.
   */
  public teardown(doc: Document = document): void {
    if (this.docAdoptedSheet && this.supportsConstructable) {
      try {
        doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter((s) => s !== this.docAdoptedSheet);
      } catch {
        // Ignore.
      }
      this.docAdoptedSheet = null;
    }

    for (const [shadowRoot, sheet] of this.adoptedSheets) {
      try {
        shadowRoot.adoptedStyleSheets = shadowRoot.adoptedStyleSheets.filter((s) => s !== sheet);
      } catch {
        // Shadow root may be detached.
      }
    }
    this.adoptedSheets.clear();

    for (const shadowRoot of this.fallbackStyleRoots) {
      try {
        shadowRoot.querySelector(`style[${SHADOW_STYLE_ATTR}="${SHADOW_STYLE_VAL}"]`)?.remove();
      } catch {
        // Ignore detached shadow root.
      }
    }
    this.fallbackStyleRoots.clear();

    for (const frameDoc of this.styledIframes) {
      try {
        frameDoc.getElementById(IFRAME_STYLE_ID)?.remove();
      } catch {
        // Frame may have unloaded or navigated cross-origin.
      }
    }
    this.styledIframes.clear();
  }
}
