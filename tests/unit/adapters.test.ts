import { describe, expect, it } from 'vitest';
import { findMatchingAdapter, SITE_ADAPTERS } from '../../src/adapters/registry';
import { THEMES } from '../../src/shared/themes';

describe('site adapter registry', () => {
  it('stays minimal and matches only curated edge-case sites', () => {
    expect(SITE_ADAPTERS.length).toBeLessThanOrEqual(5);

    expect(findMatchingAdapter('https://en.wikipedia.org/wiki/Dark_mode')?.id).toBe('wikipedia');
    expect(findMatchingAdapter('https://docs.google.com/document/d/123/edit')?.id).toBe(
      'google-docs-sheets',
    );
    expect(findMatchingAdapter('https://docs.google.com/spreadsheets/d/123/edit')?.id).toBe(
      'google-docs-sheets',
    );
    expect(findMatchingAdapter('https://www.openstreetmap.org/#map=12/51.5/-0.1')?.id).toBe('maps');
    expect(findMatchingAdapter('https://www.google.com/maps/@37.7,-122.4,12z')?.id).toBe('maps');
  });

  it('returns null for ordinary sites so the generic engine handles them', () => {
    expect(findMatchingAdapter('https://news.ycombinator.com/')).toBeNull();
    expect(findMatchingAdapter('https://example.com/article')).toBeNull();
    expect(findMatchingAdapter('not-a-url')).toBeNull();
  });

  it('ensures every adapter extra CSS snippet contains zero invert() filters', () => {
    for (const adapter of SITE_ADAPTERS) {
      const css = adapter.getExtraCss?.(THEMES.midnight) ?? '';
      expect(css).not.toMatch(/invert\s*\(/i);
    }
  });
});
