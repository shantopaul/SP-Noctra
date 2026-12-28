export type GlobalMode = 'auto' | 'always' | 'system' | 'schedule' | 'off';

export type SiteMode = 'auto' | 'always' | 'never';

export type ThemeId = 'midnight' | 'graphite' | 'warm-dark' | 'amoled';

export type DetectionClassification = 'light' | 'dark' | 'mixed';

export type IconState = 'active' | 'inactive' | 'disabled';

export interface ComfortSettings {
  /** Percentage 70–120, default 100 */
  brightness: number;
  /** Percentage 75–125, default 100 */
  contrast: number;
  /** Percentage 0–100 (blue-light warmth shift), default 0 */
  warmth: number;
  /** Percentage 0–30 (dim images/videos with hover restore), default 10 */
  dimMedia: number;
}

export interface ScheduleWindow {
  /** 24-hour HH:MM format, e.g. "19:00" */
  start: string;
  /** 24-hour HH:MM format, e.g. "07:00" */
  end: string;
}

export interface SiteRule {
  origin: string;
  mode?: SiteMode;
  themeId?: ThemeId;
  comfort?: Partial<ComfortSettings>;
  updatedAt: number;
}

export interface Settings {
  schemaVersion: number;
  globalMode: GlobalMode;
  schedule: ScheduleWindow;
  themeId: ThemeId;
  comfort: ComfortSettings;
  siteRules: Record<string, SiteRule>;
}

export interface CachedOriginState {
  detected: DetectionClassification;
  confidence: number;
  updatedAt: number;
}

export type OriginCache = Record<string, CachedOriginState>;

export type StorageSyncState = 'synced' | 'local-fallback';

export interface StorageStatus {
  state: StorageSyncState;
  syncBytesUsed: number;
  syncQuotaBytes: number;
  overflowRuleCount: number;
  lastError?: string;
}

export interface DetectionSignals {
  rootBackgroundLum: number | null;
  bodyBackgroundLum: number | null;
  weightedAreaLum: number | null;
  lightAreaRatio: number;
  darkAreaRatio: number;
  textLum: number | null;
  colorScheme: 'light' | 'dark' | 'both' | null;
  metaColorScheme: 'light' | 'dark' | 'both' | null;
  metaThemeColorLum: number | null;
  hasDarkAttributeHint: boolean;
  hasLightAttributeHint: boolean;
  respondsToPrefersDark: boolean;
}

export interface DetectionResult {
  classification: DetectionClassification;
  confidence: number;
  lowConfidence: boolean;
  reason: string;
  signals: DetectionSignals;
}

export interface TabEngineState {
  origin: string | null;
  restricted: boolean;
  active: boolean;
  effectiveMode: GlobalMode | SiteMode;
  siteRuleMode: SiteMode | null;
  themeId: ThemeId;
  comfort: ComfortSettings;
  detected: DetectionClassification | null;
  confidence: number | null;
  lowConfidence: boolean;
  statusMessage: string;
  iconState: IconState;
}

export interface ThemePalette {
  id: ThemeId;
  name: string;
  shortName: string;
  base: string;
  surface: string;
  elevated: string;
  border: string;
  text: string;
  secondary: string;
  muted: string;
  accent: string;
  success: string;
  warning: string;
  danger: string;
  shadow: string;
}

export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface HslColor {
  h: number;
  s: number;
  l: number;
  a: number;
}

export interface OklabColor {
  L: number;
  a: number;
  b: number;
  alpha: number;
}

export interface OklchColor {
  L: number;
  C: number;
  h: number;
  alpha: number;
}
