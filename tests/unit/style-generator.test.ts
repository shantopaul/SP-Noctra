import { describe, expect, it } from 'vitest';
import { buildCssVarOverrideCss, inferVarRole } from '../../src/content/css-vars';
import { generateThemeCss } from '../../src/content/style-generator';
import { THEMES } from '../../src/shared/themes';

describe('style-generator', () => {
  it('generates full mode CSS without invert() or html/body filters', () => {
    const css = generateThemeCss({
      mode: 'full',
      palette: THEMES.midnight,
      dimMediaPercent: 10,
    });

    expect(css).not.toMatch(/invert\s*\(/i);
    expect(css).toContain('@media not print');
    expect(css).toContain('@media not (forced-colors: active)');
    expect(css).toContain('@media print');
    expect(css).toContain('--spn-media-dim: 0.9;');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('color-scheme: dark;');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('::-webkit-scrollbar');
    expect(css).toContain('input:-webkit-autofill');

    // Ensure html/body rules never contain filter:
    const rootBlock = css.match(/html\[data-sp-noctra-active="full"\]\s*\{[^}]*\}/)?.[0] ?? '';
    const bodyBlock =
      css.match(/html\[data-sp-noctra-active="full"\]\s*body\s*\{[^}]*\}/)?.[0] ?? '';
    expect(rootBlock).not.toContain('filter:');
    expect(bodyBlock).not.toContain('filter:');
  });

  it('omits media dimming filter when dimMediaPercent is 0', () => {
    const css = generateThemeCss({
      mode: 'full',
      palette: THEMES.graphite,
      dimMediaPercent: 0,
    });
    expect(css).not.toContain('filter: brightness(var(--spn-media-dim))');
  });

  it('scopes mixed mode strictly to light regions', () => {
    const css = generateThemeCss({
      mode: 'mixed',
      palette: THEMES['warm-dark'],
      dimMediaPercent: 10,
    });
    expect(css).toContain('html[data-sp-noctra-active="mixed"] [data-sp-noctra-region="light"]');
  });

  it('generates minimal conservative CSS when confidence is low', () => {
    const css = generateThemeCss({
      mode: 'conservative',
      palette: THEMES.amoled,
      dimMediaPercent: 10,
    });
    expect(css).toContain('html[data-sp-noctra-active="conservative"]');
    expect(css).not.toContain('thead th');
  });
});

describe('css-vars', () => {
  it('infers semantic color roles and ignores non-color or SP Noctra variables', () => {
    expect(inferVarRole('--bg-primary')).toBe('background');
    expect(inferVarRole('--color-primary')).toBe('accent');
    expect(inferVarRole('--page-bg')).toBe('background');
    expect(inferVarRole('--card-surface')).toBe('surface');
    expect(inferVarRole('--modal-bg')).toBe('elevated');
    expect(inferVarRole('--border-color')).toBe('border');
    expect(inferVarRole('--text-muted')).toBe('text');
    expect(inferVarRole('--card-shadow')).toBe('shadow');
    expect(inferVarRole('--spacing-lg')).toBeNull();
    expect(inferVarRole('--spn-base')).toBeNull();
  });

  it('transforms safe color vars and rejects unsafe/unresolved values', () => {
    const vars = new Map<string, string>([
      ['--page-bg', '#ffffff'],
      ['--card-surface', '#f3f4f6'],
      ['--text-color', '#111827'],
      ['--bad-var', '#fff; } body { display: none'],
      ['--chained-bg', 'var(--page-bg)'],
    ]);
    const css = buildCssVarOverrideCss(vars, THEMES.midnight, 'html[data-sp-noctra-active="full"]');

    expect(css).toContain('--page-bg:');
    expect(css).toContain('--card-surface:');
    expect(css).toContain('--text-color:');
    expect(css).not.toContain('--bad-var');
    expect(css).not.toContain('--chained-bg');
    expect(css).toContain('@media not print');
  });
});
