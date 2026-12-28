import type { HslColor, OklabColor, OklchColor, RgbaColor } from '../types';

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function clampByte(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(255, Math.max(0, Math.round(value)));
}

export function normalizeHue(hue: number): number {
  if (!Number.isFinite(hue)) return 0;
  return ((hue % 360) + 360) % 360;
}

export function srgbToLinear(channel: number): number {
  const c = clamp01(channel);
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function linearToSrgb(channel: number): number {
  const c = clamp01(channel);
  return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

export function rgbaToHex(color: RgbaColor, includeAlpha = false): string {
  const toHex = (v: number) => clampByte(v).toString(16).padStart(2, '0');
  const rgb = `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
  if (!includeAlpha && color.a >= 0.999) return rgb;
  return `${rgb}${toHex(color.a * 255)}`;
}

export function rgbaToCss(color: RgbaColor): string {
  const r = clampByte(color.r);
  const g = clampByte(color.g);
  const b = clampByte(color.b);
  const a = clamp01(color.a);
  if (a >= 0.999) return `rgb(${r}, ${g}, ${b})`;
  return `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(3))})`;
}

export function rgbaToHsl(color: RgbaColor): HslColor {
  const r = clamp01(color.r / 255);
  const g = clamp01(color.g / 255);
  const b = clamp01(color.b / 255);

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;
  if (delta > 1e-6) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / delta + (g < b ? 6 : 0)) * 60;
        break;
      case g:
        h = ((b - r) / delta + 2) * 60;
        break;
      default:
        h = ((r - g) / delta + 4) * 60;
        break;
    }
  }

  return { h: normalizeHue(h), s: clamp01(s), l: clamp01(l), a: clamp01(color.a) };
}

export function hslToRgba(color: HslColor): RgbaColor {
  const h = normalizeHue(color.h) / 360;
  const s = clamp01(color.s);
  const l = clamp01(color.l);
  const a = clamp01(color.a);

  if (s <= 1e-6) {
    const v = clampByte(l * 255);
    return { r: v, g: v, b: v, a };
  }

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;

  const hueToRgb = (tInput: number): number => {
    let t = tInput;
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };

  return {
    r: clampByte(hueToRgb(h + 1 / 3) * 255),
    g: clampByte(hueToRgb(h) * 255),
    b: clampByte(hueToRgb(h - 1 / 3) * 255),
    a,
  };
}

/**
 * Björn Ottosson's OKLab conversion (perceptually uniform, ideal for hue-preserving dark mode).
 */
export function rgbaToOklab(color: RgbaColor): OklabColor {
  const r = srgbToLinear(color.r / 255);
  const g = srgbToLinear(color.g / 255);
  const b = srgbToLinear(color.b / 255);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  return {
    L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
    alpha: clamp01(color.a),
  };
}

export function oklabToRgba(color: OklabColor): RgbaColor {
  const l_ = color.L + 0.3963377774 * color.a + 0.2158037573 * color.b;
  const m_ = color.L - 0.1055613458 * color.a - 0.0638541728 * color.b;
  const s_ = color.L - 0.0894841775 * color.a - 1.291485548 * color.b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  return {
    r: clampByte(linearToSrgb(r) * 255),
    g: clampByte(linearToSrgb(g) * 255),
    b: clampByte(linearToSrgb(b) * 255),
    a: clamp01(color.alpha),
  };
}

export function rgbaToOklch(color: RgbaColor): OklchColor {
  const lab = rgbaToOklab(color);
  const C = Math.hypot(lab.a, lab.b);
  const h = C < 1e-6 ? 0 : normalizeHue((Math.atan2(lab.b, lab.a) * 180) / Math.PI);
  return { L: clamp01(lab.L), C, h, alpha: lab.alpha };
}

export function oklchToRgba(color: OklchColor): RgbaColor {
  const rad = (normalizeHue(color.h) * Math.PI) / 180;
  return oklabToRgba({
    L: clamp01(color.L),
    a: color.C * Math.cos(rad),
    b: color.C * Math.sin(rad),
    alpha: color.alpha,
  });
}

/**
 * Converts CIE Lab (D50 whitepoint per CSS Color 4) to sRGB via XYZ D50 -> XYZ D65.
 */
export function cieLabToRgba(L: number, a: number, b: number, alpha: number): RgbaColor {
  const kappa = 24389 / 27;
  const epsilon = 216 / 24389;

  const fy = (L + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;

  const fx3 = fx * fx * fx;
  const fz3 = fz * fz * fz;

  const xr = fx3 > epsilon ? fx3 : (116 * fx - 16) / kappa;
  const yr = L > kappa * epsilon ? Math.pow((L + 16) / 116, 3) : L / kappa;
  const zr = fz3 > epsilon ? fz3 : (116 * fz - 16) / kappa;

  // D50 reference white
  const x50 = xr * 0.96422;
  const y50 = yr * 1.0;
  const z50 = zr * 0.82521;

  // Bradford chromatic adaptation D50 -> D65
  const x65 = 0.9555766 * x50 - 0.0230393 * y50 + 0.0631636 * z50;
  const y65 = -0.0282895 * x50 + 1.0099416 * y50 + 0.0210077 * z50;
  const z65 = 0.0122982 * x50 - 0.020483 * y50 + 1.3299098 * z50;

  // XYZ D65 -> Linear sRGB
  const r = 3.2404542 * x65 - 1.5371385 * y65 - 0.4985314 * z65;
  const g = -0.969266 * x65 + 1.8760108 * y65 + 0.041556 * z65;
  const bl = 0.0556434 * x65 - 0.2040259 * y65 + 1.0572252 * z65;

  return {
    r: clampByte(linearToSrgb(r) * 255),
    g: clampByte(linearToSrgb(g) * 255),
    b: clampByte(linearToSrgb(bl) * 255),
    a: clamp01(alpha),
  };
}

/**
 * Standard Porter-Duff source-over alpha compositing of foreground over backdrop.
 */
export function compositeOver(foreground: RgbaColor, backdrop: RgbaColor): RgbaColor {
  const af = clamp01(foreground.a);
  const ab = clamp01(backdrop.a);
  const outA = af + ab * (1 - af);
  if (outA < 1e-6) return { r: 0, g: 0, b: 0, a: 0 };

  return {
    r: clampByte((foreground.r * af + backdrop.r * ab * (1 - af)) / outA),
    g: clampByte((foreground.g * af + backdrop.g * ab * (1 - af)) / outA),
    b: clampByte((foreground.b * af + backdrop.b * ab * (1 - af)) / outA),
    a: clamp01(outA),
  };
}

export function mixRgba(colorA: RgbaColor, colorB: RgbaColor, weightA: number): RgbaColor {
  const wA = clamp01(weightA);
  const wB = 1 - wA;
  return {
    r: clampByte(colorA.r * wA + colorB.r * wB),
    g: clampByte(colorA.g * wA + colorB.g * wB),
    b: clampByte(colorA.b * wA + colorB.b * wB),
    a: clamp01(colorA.a * wA + colorB.a * wB),
  };
}
