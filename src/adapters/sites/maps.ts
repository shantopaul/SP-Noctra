import type { SiteAdapter } from '../types';

/**
 * Web maps adapter:
 * Preserves map tile, marker, and route colors while allowing surrounding UI controls to darken.
 */
export const mapsAdapter: SiteAdapter = {
  id: 'maps',
  name: 'Maps Tile Guard',
  protectedSelectors: [
    '.gm-style',
    '.leaflet-pane',
    '.leaflet-tile-pane',
    '.mapboxgl-canvas-container',
    '.maplibregl-canvas-container',
    '.ol-viewport',
  ],
  matches(url: URL): boolean {
    const host = url.hostname.toLowerCase();
    const path = url.pathname.toLowerCase();
    return (
      host === 'www.openstreetmap.org' ||
      host === 'openstreetmap.org' ||
      (host.startsWith('www.google.') && path.startsWith('/maps')) ||
      host.startsWith('maps.google.') ||
      host === 'maps.apple.com'
    );
  },
};
