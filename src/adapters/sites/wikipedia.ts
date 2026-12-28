import type { ThemePalette } from '../../shared/types';
import type { SiteAdapter } from '../types';

/**
 * Wikipedia / Wikimedia adapter:
 * Keeps transparent black LaTeX math images legible on a soft light plate and refines infobox separation.
 */
export const wikipediaAdapter: SiteAdapter = {
  id: 'wikipedia',
  name: 'Wikipedia',
  matches(url: URL): boolean {
    return /(^|\.)(wikipedia|wikimedia|wiktionary|wikiquote|wikibooks)\.org$/i.test(url.hostname);
  },
  getExtraCss(palette: ThemePalette): string {
    return [
      '.mwe-math-fallback-image-inline,',
      '.mwe-math-fallback-image-display {',
      '  background-color: rgba(240, 244, 248, 0.94);',
      '  border-radius: 4px;',
      '  padding: 2px 4px;',
      '}',
      '.infobox, .wikitable, .navbox, .thumbinner {',
      `  background-color: ${palette.surface};`,
      `  border-color: ${palette.border};`,
      `  color: ${palette.text};`,
      '}',
      '.infobox th, .wikitable th {',
      `  background-color: ${palette.elevated};`,
      `  color: ${palette.text};`,
      '}',
    ].join('\n');
  },
};
