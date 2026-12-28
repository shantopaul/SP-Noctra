import { describe, expect, it } from 'vitest';
import {
  createDefaultSettings,
  migrateSettings,
  parseImportedSettings,
  SCHEMA_VERSION,
  serializeSettingsForExport,
} from '../../src/shared/schema';

describe('schema & migration', () => {
  it('returns safe defaults when raw data is missing or invalid', () => {
    expect(migrateSettings(null)).toEqual(createDefaultSettings());
    expect(migrateSettings('corrupt')).toEqual(createDefaultSettings());
    expect(migrateSettings([])).toEqual(createDefaultSettings());
  });

  it('clamps out-of-range comfort values and rejects invalid modes/themes', () => {
    const migrated = migrateSettings({
      schemaVersion: SCHEMA_VERSION,
      globalMode: 'invalid-mode',
      themeId: 'neon-party',
      schedule: { start: '99:99', end: '06:30' },
      comfort: { brightness: 500, contrast: -10, warmth: 55.4, dimMedia: 80 },
      siteRules: {
        'https://example.com/path/page': { mode: 'never', themeId: 'amoled', updatedAt: 123 },
        'chrome://settings': { mode: 'always', updatedAt: 456 },
      },
    });

    expect(migrated.globalMode).toBe('auto');
    expect(migrated.themeId).toBe('midnight');
    expect(migrated.schedule).toEqual({ start: '19:00', end: '06:30' });
    expect(migrated.comfort).toEqual({ brightness: 120, contrast: 75, warmth: 55, dimMedia: 30 });
    expect(Object.keys(migrated.siteRules)).toEqual(['https://example.com']);
    expect(migrated.siteRules['https://example.com']?.mode).toBe('never');
  });

  it('migrates legacy v0 shape cleanly without wiping site rules', () => {
    const migrated = migrateSettings({
      mode: 'schedule',
      theme: 'warm-dark',
      disabledSites: ['https://news.example.com'],
      alwaysDarkSites: ['https://docs.example.com'],
    });

    expect(migrated.schemaVersion).toBe(1);
    expect(migrated.globalMode).toBe('schedule');
    expect(migrated.themeId).toBe('warm-dark');
    expect(migrated.siteRules['https://news.example.com']?.mode).toBe('never');
    expect(migrated.siteRules['https://docs.example.com']?.mode).toBe('always');
  });

  it('round-trips JSON export and import and rejects malformed files', () => {
    const base = createDefaultSettings();
    base.themeId = 'graphite';
    base.siteRules['https://example.org'] = {
      origin: 'https://example.org',
      mode: 'never',
      updatedAt: 1000,
    };

    const json = serializeSettingsForExport(base);
    const parsed = parseImportedSettings(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.settings.themeId).toBe('graphite');
      expect(parsed.ruleCount).toBe(1);
    }

    expect(parseImportedSettings('').ok).toBe(false);
    expect(parseImportedSettings('{not json').ok).toBe(false);
    expect(parseImportedSettings('{"foo":"bar"}').ok).toBe(false);
  });
});
