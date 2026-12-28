import type { ThemeId, ThemePalette } from './types';

/**
 * Declarative theme registry.
 * Adding a new theme requires adding one palette object here and extending ThemeId.
 */
export const THEMES: Readonly<Record<ThemeId, ThemePalette>> = {
  midnight: {
    id: 'midnight',
    name: 'Midnight',
    shortName: 'Midnight',
    base: '#0B0F14',
    surface: '#111820',
    elevated: '#17212B',
    border: '#263241',
    text: '#E6EDF3',
    secondary: '#B7C3CF',
    muted: '#9AA9B8',
    accent: '#6EA8FE',
    success: '#4ADE80',
    warning: '#FBBF24',
    danger: '#F87171',
    shadow: '0 8px 28px rgba(0, 0, 0, 0.52)',
  },
  graphite: {
    id: 'graphite',
    name: 'Graphite',
    shortName: 'Graphite',
    base: '#101012',
    surface: '#17181B',
    elevated: '#1F2126',
    border: '#2E3138',
    text: '#ECEEF1',
    secondary: '#C4C8CF',
    muted: '#A6ABB5',
    accent: '#8AB4FF',
    success: '#4ADE80',
    warning: '#FBBF24',
    danger: '#F87171',
    shadow: '0 8px 28px rgba(0, 0, 0, 0.5)',
  },
  'warm-dark': {
    id: 'warm-dark',
    name: 'Warm Dark',
    shortName: 'Warm',
    base: '#14100D',
    surface: '#1D1813',
    elevated: '#282019',
    border: '#3A2E24',
    text: '#F2E8DC',
    secondary: '#D8C8B2',
    muted: '#B8A894',
    accent: '#E0A458',
    success: '#6EE7B7',
    warning: '#F5C451',
    danger: '#F28B82',
    shadow: '0 8px 28px rgba(0, 0, 0, 0.56)',
  },
  amoled: {
    id: 'amoled',
    name: 'AMOLED Black',
    shortName: 'AMOLED',
    base: '#000000',
    surface: '#0A0A0A',
    elevated: '#121212',
    border: '#262626',
    text: '#F5F5F5',
    secondary: '#D4D4D4',
    muted: '#A3A3A3',
    accent: '#7DD3FC',
    success: '#4ADE80',
    warning: '#FBBF24',
    danger: '#F87171',
    shadow: '0 8px 28px rgba(0, 0, 0, 0.72)',
  },
};

export const THEME_IDS: readonly ThemeId[] = ['midnight', 'graphite', 'warm-dark', 'amoled'];

export const DEFAULT_THEME_ID: ThemeId = 'midnight';

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && value in THEMES;
}

export function getTheme(themeId: ThemeId): ThemePalette {
  return THEMES[themeId] ?? THEMES[DEFAULT_THEME_ID];
}
