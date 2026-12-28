import { describe, expect, it } from 'vitest';
import { parseColor } from '../../src/shared/color/parse';

describe('parseColor', () => {
  it('parses 3, 4, 6, and 8 digit hex colors', () => {
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor('#0b0f14')).toEqual({ r: 11, g: 15, b: 20, a: 1 });
    expect(parseColor('#0008')).toMatchObject({ r: 0, g: 0, b: 0 });
    expect(parseColor('#0008')?.a).toBeCloseTo(0x88 / 255, 3);
    expect(parseColor('#ff000080')?.a).toBeCloseTo(0x80 / 255, 3);
  });

  it('parses legacy and modern rgb/rgba syntax', () => {
    expect(parseColor('rgb(17, 24, 32)')).toEqual({ r: 17, g: 24, b: 32, a: 1 });
    expect(parseColor('rgba(110, 168, 254, 0.5)')).toEqual({ r: 110, g: 168, b: 254, a: 0.5 });
    expect(parseColor('rgb(100% 0% 50% / 25%)')).toEqual({ r: 255, g: 0, b: 128, a: 0.25 });
  });

  it('parses hsl/hsla with deg, turn, rad, and grad units', () => {
    expect(parseColor('hsl(0, 100%, 50%)')).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(parseColor('hsl(0.5turn 100% 50% / 0.5)')).toEqual({ r: 0, g: 255, b: 255, a: 0.5 });
    expect(parseColor('hsl(200grad, 100%, 50%)')).toEqual({ r: 0, g: 255, b: 255, a: 1 });
    const radRed = parseColor(`hsl(${Math.PI * 2}rad, 100%, 50%)`);
    expect(radRed).toEqual({ r: 255, g: 0, b: 0, a: 1 });
  });

  it('parses named colors and transparent case-insensitively', () => {
    expect(parseColor('RebeccaPurple')).toEqual({ r: 102, g: 51, b: 153, a: 1 });
    expect(parseColor('WHITE')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseColor('transparent')).toEqual({ r: 0, g: 0, b: 0, a: 0 });
  });

  it('parses oklab, oklch, lab, and lch colors', () => {
    const okWhite = parseColor('oklch(1 0 0)');
    expect(okWhite).not.toBeNull();
    expect(okWhite!.r).toBeGreaterThanOrEqual(254);

    const okBlue = parseColor('oklch(0.7 0.14 255 / 80%)');
    expect(okBlue).not.toBeNull();
    expect(okBlue!.b).toBeGreaterThan(okBlue!.r);
    expect(okBlue!.a).toBeCloseTo(0.8, 3);

    const labWhite = parseColor('lab(100 0 0)');
    expect(labWhite).not.toBeNull();
    expect(labWhite!.r).toBeGreaterThanOrEqual(254);

    const lchBlack = parseColor('lch(0 0 0)');
    expect(lchBlack).not.toBeNull();
    expect(lchBlack!.r).toBe(0);

    const oklabMid = parseColor('oklab(0.5 0 0)');
    expect(oklabMid).not.toBeNull();
    expect(oklabMid!.r).toBeCloseTo(oklabMid!.g, 0);
  });

  it('parses color-mix() in srgb, oklab, and oklch', () => {
    const srgbMix = parseColor('color-mix(in srgb, #000000 50%, #ffffff 50%)');
    expect(srgbMix).toEqual({ r: 128, g: 128, b: 128, a: 1 });

    const okMix = parseColor('color-mix(in oklch, #ff0000 30%, #0000ff)');
    expect(okMix).not.toBeNull();
    expect(okMix!.a).toBe(1);

    const nested = parseColor('color-mix(in srgb, color-mix(in srgb, red, yellow) 50%, white)');
    expect(nested).not.toBeNull();
  });

  it('returns null safely for unresolvable or invalid strings', () => {
    expect(parseColor('var(--bg-color)')).toBeNull();
    expect(parseColor('currentColor')).toBeNull();
    expect(parseColor('inherit')).toBeNull();
    expect(parseColor('#12345')).toBeNull();
    expect(parseColor('rgb(1, 2)')).toBeNull();
    expect(parseColor('')).toBeNull();
    expect(parseColor('not-a-color')).toBeNull();
  });
});
