import { getRelativeLuminance } from '../shared/color/contrast';
import { parseColor } from '../shared/color/parse';
import { BG_IMAGE_ATTR, BG_SCRIM_ATTR, LOGO_ATTR, QR_ATTR } from './style-generator';

const QR_HINT_PATTERN = /\b(qr[-_ ]?code|qrcode|barcode|ean-?13|upc-?a)\b/i;
const DARK_LOGO_FILENAME_PATTERN =
  /(logo|brand|wordmark).*(dark|black|mono|ink)|(dark|black|mono).*(logo|brand|wordmark)/i;

function isLikelyChartSvg(svg: SVGSVGElement): boolean {
  if (svg.classList.contains('recharts-surface') || svg.hasAttribute('data-chart')) return true;
  if (svg.querySelector('.tick, .recharts-layer, .highcharts-root, .echarts')) return true;
  const shapes = svg.querySelectorAll(
    'path, rect, circle, ellipse, polygon, polyline, line',
  ).length;
  const texts = svg.querySelectorAll('text').length;
  return shapes >= 12 && texts >= 3;
}

function isMonochromeDarkSvg(svg: SVGSVGElement, win: Window): boolean {
  const rect = svg.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0 || rect.width > 180 || rect.height > 90) {
    return false;
  }
  if (isLikelyChartSvg(svg)) return false;

  const paintables = svg.querySelectorAll('path, circle, ellipse, rect, polygon, polyline, line');
  if (paintables.length === 0 || paintables.length > 24) return false;

  const uniqueColors = new Set<string>();
  let darkCount = 0;

  for (const el of Array.from(paintables)) {
    const style = win.getComputedStyle(el);
    const candidates = [style.fill, style.stroke];
    for (const raw of candidates) {
      if (!raw || raw === 'none' || raw === 'transparent' || raw.startsWith('url(')) continue;
      const parsed = parseColor(raw);
      if (!parsed || parsed.a < 0.2) continue;
      const key = `${Math.round(parsed.r / 12)},${Math.round(parsed.g / 12)},${Math.round(parsed.b / 12)}`;
      uniqueColors.add(key);
      if (getRelativeLuminance(parsed) < 0.14) {
        darkCount += 1;
      }
    }
  }

  // Strictly monochrome (1 dark ink color) so multi-color brand logos are never recolored.
  return uniqueColors.size === 1 && darkCount >= 1;
}

function isQrOrBarcodeElement(el: Element): boolean {
  const attrText = [
    el.getAttribute('alt') ?? '',
    el.getAttribute('aria-label') ?? '',
    el.getAttribute('title') ?? '',
    el.id ?? '',
    typeof el.className === 'string' ? el.className : '',
    el instanceof HTMLImageElement ? el.src : '',
  ].join(' ');
  return QR_HINT_PATTERN.test(attrText);
}

function isExplicitDarkLogoImage(img: HTMLImageElement): boolean {
  const rect = img.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0 || rect.width > 220 || rect.height > 100) {
    return false;
  }
  const meta = [
    img.getAttribute('alt') ?? '',
    img.getAttribute('class') ?? '',
    img.getAttribute('src') ?? '',
  ].join(' ');
  return DARK_LOGO_FILENAME_PATTERN.test(meta);
}

function hasDirectVisibleText(el: Element): boolean {
  for (const node of Array.from(el.childNodes)) {
    if (
      node.nodeType === Node.TEXT_NODE &&
      node.textContent &&
      node.textContent.trim().length > 2
    ) {
      return true;
    }
  }
  return Boolean(el.querySelector('h1, h2, h3, p'));
}

/**
 * Applies non-destructive media guards on a page or subtree:
 * - Protects background-image containers from solid dark fills (adds scrim only when text sits on top).
 * - Rescues monochrome dark inline SVG logos/icons (leaves multi-color logos and charts untouched).
 * - Places explicit dark-variant logo images on a subtle light chip.
 * - Keeps QR codes and barcodes on a crisp white plate so they remain scannable.
 */
export function applyMediaGuards(root: ParentNode = document): void {
  const doc = root instanceof Document ? root : (root.ownerDocument ?? document);
  const win = doc.defaultView ?? window;

  // 1. QR codes & barcodes (img, canvas, svg)
  const codeCandidates = root.querySelectorAll('img, canvas, svg');
  for (const el of Array.from(codeCandidates)) {
    if (el.hasAttribute(QR_ATTR)) continue;
    if (isQrOrBarcodeElement(el)) {
      el.setAttribute(QR_ATTR, 'plate');
    }
  }

  // 2. Monochrome dark inline SVG logos/icons
  const svgs = root.querySelectorAll('svg');
  const svgLimit = Math.min(svgs.length, 200);
  for (let i = 0; i < svgLimit; i += 1) {
    const svg = svgs[i];
    if (!svg || svg.hasAttribute(LOGO_ATTR) || svg.hasAttribute(QR_ATTR)) continue;
    if (isMonochromeDarkSvg(svg, win)) {
      svg.setAttribute(LOGO_ATTR, 'glyph');
    }
  }

  // 3. Explicit dark logo image variants
  const imgs = root.querySelectorAll('img');
  const imgLimit = Math.min(imgs.length, 150);
  for (let i = 0; i < imgLimit; i += 1) {
    const img = imgs[i];
    if (!img || img.hasAttribute(LOGO_ATTR) || img.hasAttribute(QR_ATTR)) continue;
    if (isExplicitDarkLogoImage(img)) {
      img.setAttribute(LOGO_ATTR, 'plate');
    }
  }

  // 4. Background-image containers (skip painting solid dark over photos/hero banners)
  const containers = root.querySelectorAll('div, section, header, article, aside, figure, a, span');
  const containerLimit = Math.min(containers.length, 250);
  for (let i = 0; i < containerLimit; i += 1) {
    const el = containers[i];
    if (!el || el.hasAttribute(BG_IMAGE_ATTR)) continue;
    const style = win.getComputedStyle(el);
    if (!style.backgroundImage || !style.backgroundImage.includes('url(')) continue;

    el.setAttribute(BG_IMAGE_ATTR, 'true');
    const textParsed = parseColor(style.color);
    // Add a subtle scrim only when text sits on top and isn't already strongly light.
    if (hasDirectVisibleText(el) && textParsed && getRelativeLuminance(textParsed) < 0.7) {
      el.setAttribute(BG_SCRIM_ATTR, 'true');
    }
  }
}

/**
 * Removes all media-guard markers cleanly during teardown/toggle-off.
 */
export function clearMediaMarkers(root: ParentNode = document): void {
  const selector = `[${LOGO_ATTR}], [${BG_IMAGE_ATTR}], [${BG_SCRIM_ATTR}], [${QR_ATTR}]`;
  for (const el of Array.from(root.querySelectorAll(selector))) {
    el.removeAttribute(LOGO_ATTR);
    el.removeAttribute(BG_IMAGE_ATTR);
    el.removeAttribute(BG_SCRIM_ATTR);
    el.removeAttribute(QR_ATTR);
  }
}
