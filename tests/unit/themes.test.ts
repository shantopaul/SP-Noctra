import { describe, expect, it } from 'vitest';
import {
  getContrastRatio,
  getRelativeLuminance,
  WCAG_AA_NORMAL,
} from '../../src/shared/color/contrast';
import { parseColor } from '../../src/shared/color/parse';
import { THEME_IDS, THEMES } from '../../src/shared/themes';

describe('theme palette compliance', () => {
  for (const id of THEME_IDS) {
    const theme = THEMES[id];

    it(`${theme.name} maintains layered surface progression`, () => {
      const baseLum = getRelativeLuminance(parseColor(theme.base)!);
      const surfaceLum = getRelativeLuminance(parseColor(theme.surface)!);
      const elevatedLum = getRelativeLuminance(parseColor(theme.elevated)!);

      expect(baseLum).toBeLessThan(surfaceLum);
      expect(surfaceLum).toBeLessThan(elevatedLum);
    });

    it(`${theme.name} meets WCAG AA contrast for text, secondary, muted, and accent`, () => {
      const surfaces = [theme.base, theme.surface, theme.elevated].map((hex) => parseColor(hex)!);
      const foregrounds = [
        ['text', theme.text],
        ['secondary', theme.secondary],
        ['muted', theme.muted],
        ['accent', theme.accent],
      ] as const;

      for (const [label, hex] of foregrounds) {
        const fg = parseColor(hex)!;
        for (const bg of surfaces) {
          const ratio = getContrastRatio(fg, bg);
          expect(
            ratio,
            `${theme.name} ${label} (${hex}) contrast ${ratio.toFixed(2)}`,
          ).toBeGreaterThanOrEqual(WCAG_AA_NORMAL);
        }
      }
    });
  }
});
