import { isThemeId, DEFAULT_THEME_ID } from './themes';
import { isValidTimeString } from './schedule';
import type {
  ComfortSettings,
  GlobalMode,
  ScheduleWindow,
  Settings,
  SiteMode,
  SiteRule,
} from './types';

export const SCHEMA_VERSION = 1;

export const GLOBAL_MODES: readonly GlobalMode[] = ['auto', 'always', 'system', 'schedule', 'off'];
export const SITE_MODES: readonly SiteMode[] = ['auto', 'always', 'never'];

export const COMFORT_BOUNDS = {
  brightness: { min: 70, max: 120, default: 100 },
  contrast: { min: 75, max: 125, default: 100 },
  warmth: { min: 0, max: 100, default: 0 },
  dimMedia: { min: 0, max: 30, default: 10 },
} as const;

export const DEFAULT_COMFORT: ComfortSettings = {
  brightness: COMFORT_BOUNDS.brightness.default,
  contrast: COMFORT_BOUNDS.contrast.default,
  warmth: COMFORT_BOUNDS.warmth.default,
  dimMedia: COMFORT_BOUNDS.dimMedia.default,
};

export const DEFAULT_SCHEDULE: ScheduleWindow = {
  start: '19:00',
  end: '07:00',
};

export function createDefaultSettings(): Settings {
  return {
    schemaVersion: SCHEMA_VERSION,
    globalMode: 'auto',
    schedule: { ...DEFAULT_SCHEDULE },
    themeId: DEFAULT_THEME_ID,
    comfort: { ...DEFAULT_COMFORT },
    siteRules: {},
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isGlobalMode(value: unknown): value is GlobalMode {
  return typeof value === 'string' && (GLOBAL_MODES as readonly string[]).includes(value);
}

export function isSiteMode(value: unknown): value is SiteMode {
  return typeof value === 'string' && (SITE_MODES as readonly string[]).includes(value);
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function sanitizeComfort(input: unknown): ComfortSettings {
  if (!isPlainObject(input)) return { ...DEFAULT_COMFORT };
  return {
    brightness: clampNumber(
      input['brightness'],
      COMFORT_BOUNDS.brightness.min,
      COMFORT_BOUNDS.brightness.max,
      COMFORT_BOUNDS.brightness.default,
    ),
    contrast: clampNumber(
      input['contrast'],
      COMFORT_BOUNDS.contrast.min,
      COMFORT_BOUNDS.contrast.max,
      COMFORT_BOUNDS.contrast.default,
    ),
    warmth: clampNumber(
      input['warmth'],
      COMFORT_BOUNDS.warmth.min,
      COMFORT_BOUNDS.warmth.max,
      COMFORT_BOUNDS.warmth.default,
    ),
    dimMedia: clampNumber(
      input['dimMedia'],
      COMFORT_BOUNDS.dimMedia.min,
      COMFORT_BOUNDS.dimMedia.max,
      COMFORT_BOUNDS.dimMedia.default,
    ),
  };
}

export function sanitizePartialComfort(input: unknown): Partial<ComfortSettings> | undefined {
  if (!isPlainObject(input)) return undefined;
  const out: Partial<ComfortSettings> = {};
  for (const key of ['brightness', 'contrast', 'warmth', 'dimMedia'] as const) {
    const raw = input[key];
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      const bound = COMFORT_BOUNDS[key];
      out[key] = Math.min(bound.max, Math.max(bound.min, Math.round(raw)));
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function sanitizeSchedule(input: unknown): ScheduleWindow {
  if (!isPlainObject(input)) return { ...DEFAULT_SCHEDULE };
  const start = isValidTimeString(input['start']) ? input['start'] : DEFAULT_SCHEDULE.start;
  const end = isValidTimeString(input['end']) ? input['end'] : DEFAULT_SCHEDULE.end;
  return { start, end };
}

function normalizeRuleOrigin(rawOrigin: string): string | null {
  try {
    const url = new URL(rawOrigin);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function sanitizeSiteRule(originKey: string, input: unknown): SiteRule | null {
  const origin = normalizeRuleOrigin(originKey);
  if (!origin || !isPlainObject(input)) return null;

  const mode = isSiteMode(input['mode']) ? input['mode'] : undefined;
  const themeId = isThemeId(input['themeId']) ? input['themeId'] : undefined;
  const comfort = sanitizePartialComfort(input['comfort']);
  const updatedAt =
    typeof input['updatedAt'] === 'number' && Number.isFinite(input['updatedAt'])
      ? input['updatedAt']
      : Date.now();

  if (mode === undefined && themeId === undefined && comfort === undefined) {
    return null;
  }

  const rule: SiteRule = { origin, updatedAt };
  if (mode !== undefined) rule.mode = mode;
  if (themeId !== undefined) rule.themeId = themeId;
  if (comfort !== undefined) rule.comfort = comfort;
  return rule;
}

/**
 * Legacy v0 -> v1 migration helper.
 * Handles flat/legacy keys (e.g., mode/theme/whitelist/blacklist/rules) without losing user preferences.
 */
function migrateV0ToV1(raw: Record<string, unknown>): Settings {
  const defaults = createDefaultSettings();
  const modeCandidate = raw['globalMode'] ?? raw['mode'];
  const themeCandidate = raw['themeId'] ?? raw['theme'];

  const siteRules: Record<string, SiteRule> = {};

  if (Array.isArray(raw['disabledSites'])) {
    for (const item of raw['disabledSites']) {
      if (typeof item === 'string') {
        const rule = sanitizeSiteRule(item, { mode: 'never', updatedAt: Date.now() });
        if (rule) siteRules[rule.origin] = rule;
      }
    }
  }

  if (Array.isArray(raw['alwaysDarkSites'])) {
    for (const item of raw['alwaysDarkSites']) {
      if (typeof item === 'string') {
        const rule = sanitizeSiteRule(item, { mode: 'always', updatedAt: Date.now() });
        if (rule) siteRules[rule.origin] = rule;
      }
    }
  }

  const rawRules = raw['siteRules'] ?? raw['rules'];
  if (isPlainObject(rawRules)) {
    for (const [key, value] of Object.entries(rawRules)) {
      const rule = sanitizeSiteRule(key, value);
      if (rule) siteRules[rule.origin] = rule;
    }
  }

  return {
    schemaVersion: 1,
    globalMode: isGlobalMode(modeCandidate) ? modeCandidate : defaults.globalMode,
    schedule: sanitizeSchedule(raw['schedule']),
    themeId: isThemeId(themeCandidate) ? themeCandidate : defaults.themeId,
    comfort: sanitizeComfort(raw['comfort']),
    siteRules,
  };
}

/**
 * Runs sequential version migrations and sanitizes every field.
 * Never throws and never returns partial/corrupted settings.
 */
export function migrateSettings(raw: unknown): Settings {
  if (!isPlainObject(raw)) return createDefaultSettings();

  const versionRaw = raw['schemaVersion'];
  const version =
    typeof versionRaw === 'number' && Number.isInteger(versionRaw) && versionRaw >= 0
      ? versionRaw
      : 0;

  let working: Settings;
  if (version < 1) {
    working = migrateV0ToV1(raw);
  } else {
    const siteRules: Record<string, SiteRule> = {};
    if (isPlainObject(raw['siteRules'])) {
      for (const [key, value] of Object.entries(raw['siteRules'])) {
        const rule = sanitizeSiteRule(key, value);
        if (rule) siteRules[rule.origin] = rule;
      }
    }

    working = {
      schemaVersion: SCHEMA_VERSION,
      globalMode: isGlobalMode(raw['globalMode']) ? raw['globalMode'] : 'auto',
      schedule: sanitizeSchedule(raw['schedule']),
      themeId: isThemeId(raw['themeId']) ? raw['themeId'] : DEFAULT_THEME_ID,
      comfort: sanitizeComfort(raw['comfort']),
      siteRules,
    };
  }

  return working;
}

export function mergeEffectiveComfort(
  globalComfort: ComfortSettings,
  override?: Partial<ComfortSettings>,
): ComfortSettings {
  if (!override) return { ...globalComfort };
  return sanitizeComfort({ ...globalComfort, ...override });
}

export type ImportParseResult =
  { ok: true; settings: Settings; ruleCount: number } | { ok: false; error: string };

export function parseImportedSettings(jsonText: string): ImportParseResult {
  if (typeof jsonText !== 'string' || jsonText.trim().length === 0) {
    return { ok: false, error: 'Import file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Imported JSON must be an object.' };
  }

  const recognizedKeys = [
    'schemaVersion',
    'globalMode',
    'schedule',
    'themeId',
    'comfort',
    'siteRules',
  ];
  const hasAnyKey = recognizedKeys.some((k) => k in parsed);
  if (!hasAnyKey) {
    return { ok: false, error: 'JSON does not match SP Noctra settings format.' };
  }

  const settings = migrateSettings(parsed);
  return { ok: true, settings, ruleCount: Object.keys(settings.siteRules).length };
}

export function serializeSettingsForExport(settings: Settings): string {
  return JSON.stringify(settings, null, 2);
}
