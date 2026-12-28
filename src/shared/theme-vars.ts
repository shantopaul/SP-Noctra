import { applyComfortToPalette } from './color/transform';
import { getTheme } from './themes';
import type { ComfortSettings, ThemeId } from './types';

/**
 * Applies the active theme palette (with live eye comfort adjustments) directly onto
 * an extension UI document's root CSS custom properties.
 */
export function applyUiTheme(doc: Document, themeId: ThemeId, comfort?: ComfortSettings): void {
  const basePalette = getTheme(themeId);
  const palette = comfort ? applyComfortToPalette(basePalette, comfort) : basePalette;
  const root = doc.documentElement;

  root.style.setProperty('--spn-base', palette.base);
  root.style.setProperty('--spn-surface', palette.surface);
  root.style.setProperty('--spn-elevated', palette.elevated);
  root.style.setProperty('--spn-border', palette.border);
  root.style.setProperty('--spn-text', palette.text);
  root.style.setProperty('--spn-secondary', palette.secondary);
  root.style.setProperty('--spn-muted', palette.muted);
  root.style.setProperty('--spn-accent', palette.accent);
  root.style.setProperty('--spn-success', palette.success);
  root.style.setProperty('--spn-warning', palette.warning);
  root.style.setProperty('--spn-danger', palette.danger);
  root.style.setProperty('--spn-shadow', palette.shadow);
  root.setAttribute('data-spn-theme', themeId);
}
