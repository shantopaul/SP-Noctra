import type { SiteAdapter } from '../types';

/**
 * Canvas-based document & spreadsheet editor guard:
 * Uses conservative mode and protects rendering canvases so documents, charts, and formulas stay true.
 */
export const googleDocsAdapter: SiteAdapter = {
  id: 'google-docs-sheets',
  name: 'Google Docs & Sheets',
  preferredMode: 'conservative',
  protectedSelectors: [
    '.kix-appview-editor',
    '.kix-page',
    '#waffle-grid-container',
    '.punch-viewer-content',
    'canvas',
  ],
  matches(url: URL): boolean {
    return (
      url.hostname.toLowerCase() === 'docs.google.com' &&
      /^\/(document|spreadsheets|presentation)\//i.test(url.pathname)
    );
  },
};
