import type { RgbaColor } from '../types';
import {
  cieLabToRgba,
  clamp01,
  clampByte,
  hslToRgba,
  mixRgba,
  oklabToRgba,
  oklchToRgba,
  rgbaToOklab,
  rgbaToOklch,
} from './convert';

/** Complete CSS Color Level 4 named colors mapped to 6-digit hex strings. */
const NAMED_COLORS: Readonly<Record<string, string>> = {
  aliceblue: '#f0f8ff',
  antiquewhite: '#faebd7',
  aqua: '#00ffff',
  aquamarine: '#7fffd4',
  azure: '#f0ffff',
  beige: '#f5f5dc',
  bisque: '#ffe4c4',
  black: '#000000',
  blanchedalmond: '#ffebcd',
  blue: '#0000ff',
  blueviolet: '#8a2be2',
  brown: '#a52a2a',
  burlywood: '#deb887',
  cadetblue: '#5f9ea0',
  chartreuse: '#7fff00',
  chocolate: '#d2691e',
  coral: '#ff7f50',
  cornflowerblue: '#6495ed',
  cornsilk: '#fff8dc',
  crimson: '#dc143c',
  cyan: '#00ffff',
  darkblue: '#00008b',
  darkcyan: '#008b8b',
  darkgoldenrod: '#b8860b',
  darkgray: '#a9a9a9',
  darkgreen: '#006400',
  darkgrey: '#a9a9a9',
  darkkhaki: '#bdb76b',
  darkmagenta: '#8b008b',
  darkolivegreen: '#556b2f',
  darkorange: '#ff8c00',
  darkorchid: '#9932cc',
  darkred: '#8b0000',
  darksalmon: '#e9967a',
  darkseagreen: '#8fbc8f',
  darkslateblue: '#483d8b',
  darkslategray: '#2f4f4f',
  darkslategrey: '#2f4f4f',
  darkturquoise: '#00ced1',
  darkviolet: '#9400d3',
  deeppink: '#ff1493',
  deepskyblue: '#00bfff',
  dimgray: '#696969',
  dimgrey: '#696969',
  dodgerblue: '#1e90ff',
  firebrick: '#b22222',
  floralwhite: '#fffaf0',
  forestgreen: '#228b22',
  fuchsia: '#ff00ff',
  gainsboro: '#dcdcdc',
  ghostwhite: '#f8f8ff',
  gold: '#ffd700',
  goldenrod: '#daa520',
  gray: '#808080',
  green: '#008000',
  greenyellow: '#adff2f',
  grey: '#808080',
  honeydew: '#f0fff0',
  hotpink: '#ff69b4',
  indianred: '#cd5c5c',
  indigo: '#4b0082',
  ivory: '#fffff0',
  khaki: '#f0e68c',
  lavender: '#e6e6fa',
  lavenderblush: '#fff0f5',
  lawngreen: '#7cfc00',
  lemonchiffon: '#fffacd',
  lightblue: '#add8e6',
  lightcoral: '#f08080',
  lightcyan: '#e0ffff',
  lightgoldenrodyellow: '#fafad2',
  lightgray: '#d3d3d3',
  lightgreen: '#90ee90',
  lightgrey: '#d3d3d3',
  lightpink: '#ffb6c1',
  lightsalmon: '#ffa07a',
  lightseagreen: '#20b2aa',
  lightskyblue: '#87cefa',
  lightslategray: '#778899',
  lightslategrey: '#778899',
  lightsteelblue: '#b0c4de',
  lightyellow: '#ffffe0',
  lime: '#00ff00',
  limegreen: '#32cd32',
  linen: '#faf0e6',
  magenta: '#ff00ff',
  maroon: '#800000',
  mediumaquamarine: '#66cdaa',
  mediumblue: '#0000cd',
  mediumorchid: '#ba55d3',
  mediumpurple: '#9370db',
  mediumseagreen: '#3cb371',
  mediumslateblue: '#7b68ee',
  mediumspringgreen: '#00fa9a',
  mediumturquoise: '#48d1cc',
  mediumvioletred: '#c71585',
  midnightblue: '#191970',
  mintcream: '#f5fffa',
  mistyrose: '#ffe4e1',
  moccasin: '#ffe4b5',
  navajowhite: '#ffdead',
  navy: '#000080',
  oldlace: '#fdf5e6',
  olive: '#808000',
  olivedrab: '#6b8e23',
  orange: '#ffa500',
  orangered: '#ff4500',
  orchid: '#da70d6',
  palegoldenrod: '#eee8aa',
  palegreen: '#98fb98',
  paleturquoise: '#afeeee',
  palevioletred: '#db7093',
  papayawhip: '#ffefd5',
  peachpuff: '#ffdab9',
  peru: '#cd853f',
  pink: '#ffc0cb',
  plum: '#dda0dd',
  powderblue: '#b0e0e6',
  purple: '#800080',
  rebeccapurple: '#663399',
  red: '#ff0000',
  rosybrown: '#bc8f8f',
  royalblue: '#4169e1',
  saddlebrown: '#8b4513',
  salmon: '#fa8072',
  sandybrown: '#f4a460',
  seagreen: '#2e8b57',
  seashell: '#fff5ee',
  sienna: '#a0522d',
  silver: '#c0c0c0',
  skyblue: '#87ceeb',
  slateblue: '#6a5acd',
  slategray: '#708090',
  slategrey: '#708090',
  snow: '#fffafa',
  springgreen: '#00ff7f',
  steelblue: '#4682b4',
  tan: '#d2b48c',
  teal: '#008080',
  thistle: '#d8bfd8',
  tomato: '#ff6347',
  turquoise: '#40e0d0',
  violet: '#ee82ee',
  wheat: '#f5deb3',
  white: '#ffffff',
  whitesmoke: '#f5f5f5',
  yellow: '#ffff00',
  yellowgreen: '#9acd32',
};

function parseHex(raw: string): RgbaColor | null {
  const hex = raw.slice(1);
  if (hex.length === 3 || hex.length === 4) {
    const r = parseInt(hex[0]! + hex[0]!, 16);
    const g = parseInt(hex[1]! + hex[1]!, 16);
    const b = parseInt(hex[2]! + hex[2]!, 16);
    const a = hex.length === 4 ? parseInt(hex[3]! + hex[3]!, 16) / 255 : 1;
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) || Number.isNaN(a)) return null;
    return { r, g, b, a };
  }
  if (hex.length === 6 || hex.length === 8) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) || Number.isNaN(a)) return null;
    return { r, g, b, a };
  }
  return null;
}

function parseNumberOrPercent(token: string, maxForPercent: number): number | null {
  const clean = token.trim();
  if (clean.toLowerCase() === 'none') return 0;
  if (clean.endsWith('%')) {
    const n = Number(clean.slice(0, -1));
    return Number.isFinite(n) ? (n / 100) * maxForPercent : null;
  }
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
}

function parseAlpha(token: string | undefined): number | null {
  if (token === undefined) return 1;
  const val = parseNumberOrPercent(token, 1);
  return val === null ? null : clamp01(val);
}

function parseAngle(token: string): number | null {
  const clean = token.trim().toLowerCase();
  if (clean === 'none') return 0;
  if (clean.endsWith('deg')) {
    const n = Number(clean.slice(0, -3));
    return Number.isFinite(n) ? n : null;
  }
  if (clean.endsWith('grad')) {
    const n = Number(clean.slice(0, -4));
    return Number.isFinite(n) ? n * 0.9 : null;
  }
  if (clean.endsWith('rad')) {
    const n = Number(clean.slice(0, -3));
    return Number.isFinite(n) ? (n * 180) / Math.PI : null;
  }
  if (clean.endsWith('turn')) {
    const n = Number(clean.slice(0, -4));
    return Number.isFinite(n) ? n * 360 : null;
  }
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
}

function splitChannels(body: string): { channels: string[]; alpha?: string } | null {
  const trimmed = body.trim();
  if (!trimmed) return null;

  if (trimmed.includes(',')) {
    const parts = trimmed.split(',').map((p) => p.trim());
    if (parts.length < 3 || parts.length > 4) return null;
    return { channels: parts.slice(0, 3), alpha: parts[3] };
  }

  const slashParts = trimmed.split('/');
  if (slashParts.length > 2) return null;
  const channels = slashParts[0]!.trim().split(/\s+/).filter(Boolean);
  if (channels.length !== 3) return null;
  return {
    channels,
    alpha: slashParts[1]?.trim(),
  };
}

/** Splits top-level comma-separated arguments while respecting nested parentheses. */
export function splitTopLevelCommas(input: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      parts.push(input.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(input.slice(start).trim());
  return parts.filter(Boolean);
}

function parseColorMix(body: string, depth: number): RgbaColor | null {
  if (depth > 4) return null;
  const parts = splitTopLevelCommas(body);
  if (parts.length !== 3) return null;

  const spacePart = parts[0]!.toLowerCase();
  if (!spacePart.startsWith('in ')) return null;
  const space = spacePart.slice(3).trim().split(/\s+/)[0] ?? 'srgb';

  const parseMixStop = (stop: string): { color: RgbaColor; pct: number | null } | null => {
    const tokens = stop.trim().split(/\s+/);
    let pct: number | null = null;
    let colorStr = stop.trim();
    const last = tokens[tokens.length - 1];
    if (last && last.endsWith('%') && tokens.length >= 2) {
      const n = Number(last.slice(0, -1));
      if (Number.isFinite(n)) {
        pct = clamp01(n / 100);
        colorStr = stop.slice(0, stop.lastIndexOf(last)).trim();
      }
    }
    const color = parseColorInternal(colorStr, depth + 1);
    if (!color) return null;
    return { color, pct };
  };

  const stopA = parseMixStop(parts[1]!);
  const stopB = parseMixStop(parts[2]!);
  if (!stopA || !stopB) return null;

  let wA = 0.5;
  if (stopA.pct !== null && stopB.pct !== null) {
    const sum = stopA.pct + stopB.pct;
    wA = sum > 0 ? stopA.pct / sum : 0.5;
  } else if (stopA.pct !== null) {
    wA = stopA.pct;
  } else if (stopB.pct !== null) {
    wA = 1 - stopB.pct;
  }

  if (space === 'oklab' || space === 'oklch') {
    const labA = rgbaToOklab(stopA.color);
    const labB = rgbaToOklab(stopB.color);
    const wB = 1 - wA;
    if (space === 'oklch') {
      const lchA = rgbaToOklch(stopA.color);
      const lchB = rgbaToOklch(stopB.color);
      let dh = lchB.h - lchA.h;
      if (dh > 180) dh -= 360;
      if (dh < -180) dh += 360;
      return oklchToRgba({
        L: lchA.L * wA + lchB.L * wB,
        C: lchA.C * wA + lchB.C * wB,
        h: lchA.h + dh * wB,
        alpha: lchA.alpha * wA + lchB.alpha * wB,
      });
    }
    return oklabToRgba({
      L: labA.L * wA + labB.L * wB,
      a: labA.a * wA + labB.a * wB,
      b: labA.b * wA + labB.b * wB,
      alpha: labA.alpha * wA + labB.alpha * wB,
    });
  }

  return mixRgba(stopA.color, stopB.color, wA);
}

function parseColorInternal(raw: string, depth: number): RgbaColor | null {
  if (!raw || typeof raw !== 'string') return null;
  const clean = raw.trim().toLowerCase();
  if (!clean) return null;

  if (clean === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };

  if (clean.startsWith('#')) return parseHex(clean);

  const namedHex = NAMED_COLORS[clean];
  if (namedHex) return parseHex(namedHex);

  const openIdx = clean.indexOf('(');
  if (openIdx === -1 || !clean.endsWith(')')) return null;

  const fn = clean.slice(0, openIdx).trim();
  const body = clean.slice(openIdx + 1, -1);

  if (fn === 'rgb' || fn === 'rgba') {
    const split = splitChannels(body);
    if (!split) return null;
    const r = parseNumberOrPercent(split.channels[0]!, 255);
    const g = parseNumberOrPercent(split.channels[1]!, 255);
    const b = parseNumberOrPercent(split.channels[2]!, 255);
    const a = parseAlpha(split.alpha);
    if (r === null || g === null || b === null || a === null) return null;
    return { r: clampByte(r), g: clampByte(g), b: clampByte(b), a };
  }

  if (fn === 'hsl' || fn === 'hsla') {
    const split = splitChannels(body);
    if (!split) return null;
    const h = parseAngle(split.channels[0]!);
    const s = parseNumberOrPercent(split.channels[1]!, 1);
    const l = parseNumberOrPercent(split.channels[2]!, 1);
    const a = parseAlpha(split.alpha);
    if (h === null || s === null || l === null || a === null) return null;
    return hslToRgba({ h, s: clamp01(s), l: clamp01(l), a });
  }

  if (fn === 'oklab') {
    const split = splitChannels(body);
    if (!split) return null;
    const L = parseNumberOrPercent(split.channels[0]!, 1);
    const a = parseNumberOrPercent(split.channels[1]!, 0.4);
    const b = parseNumberOrPercent(split.channels[2]!, 0.4);
    const alpha = parseAlpha(split.alpha);
    if (L === null || a === null || b === null || alpha === null) return null;
    return oklabToRgba({ L: clamp01(L), a, b, alpha });
  }

  if (fn === 'oklch') {
    const split = splitChannels(body);
    if (!split) return null;
    const L = parseNumberOrPercent(split.channels[0]!, 1);
    const C = parseNumberOrPercent(split.channels[1]!, 0.4);
    const h = parseAngle(split.channels[2]!);
    const alpha = parseAlpha(split.alpha);
    if (L === null || C === null || h === null || alpha === null) return null;
    return oklchToRgba({ L: clamp01(L), C: Math.max(0, C), h, alpha });
  }

  if (fn === 'lab') {
    const split = splitChannels(body);
    if (!split) return null;
    const L = parseNumberOrPercent(split.channels[0]!, 100);
    const a = parseNumberOrPercent(split.channels[1]!, 125);
    const b = parseNumberOrPercent(split.channels[2]!, 125);
    const alpha = parseAlpha(split.alpha);
    if (L === null || a === null || b === null || alpha === null) return null;
    return cieLabToRgba(Math.min(100, Math.max(0, L)), a, b, alpha);
  }

  if (fn === 'lch') {
    const split = splitChannels(body);
    if (!split) return null;
    const L = parseNumberOrPercent(split.channels[0]!, 100);
    const C = parseNumberOrPercent(split.channels[1]!, 150);
    const h = parseAngle(split.channels[2]!);
    const alpha = parseAlpha(split.alpha);
    if (L === null || C === null || h === null || alpha === null) return null;
    const rad = (h * Math.PI) / 180;
    return cieLabToRgba(
      Math.min(100, Math.max(0, L)),
      Math.max(0, C) * Math.cos(rad),
      Math.max(0, C) * Math.sin(rad),
      alpha,
    );
  }

  if (fn === 'color-mix') {
    return parseColorMix(body, depth);
  }

  // Unresolvable runtime keywords (currentColor, inherit, var(--...)) return null safely.
  return null;
}

/**
 * Parses a CSS color string into RGBA (0–255 RGB, 0–1 A).
 * Returns null without throwing for unsupported or unresolvable values.
 */
export function parseColor(raw: string): RgbaColor | null {
  return parseColorInternal(raw, 0);
}
