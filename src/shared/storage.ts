import { createDefaultSettings, migrateSettings } from './schema';
import type {
  CachedOriginState,
  DetectionClassification,
  OriginCache,
  Settings,
  SiteRule,
  StorageStatus,
} from './types';

export const STORAGE_KEYS = {
  settings: 'spNoctraSettings',
  settingsFallback: 'spNoctraSettingsFallback',
  originCache: 'spNoctraCache',
  storageMeta: 'spNoctraStorageMeta',
} as const;

/** Safe conservative limits below Chrome's official sync caps (100KB total / 8KB per item). */
export const SYNC_TOTAL_LIMIT = 90_000;
export const SYNC_ITEM_LIMIT = 7_500;
export const ORIGIN_CACHE_MAX_ENTRIES = 1_000;

export function estimateUtf8Bytes(value: unknown): number {
  const json = JSON.stringify(value) ?? '';
  return new TextEncoder().encode(json).length;
}

export function pruneOriginCache(
  cache: OriginCache,
  maxEntries: number = ORIGIN_CACHE_MAX_ENTRIES,
): OriginCache {
  const entries = Object.entries(cache);
  if (entries.length <= maxEntries) return cache;
  entries.sort((a, b) => b[1].updatedAt - a[1].updatedAt);
  const pruned: OriginCache = {};
  for (const [origin, state] of entries.slice(0, maxEntries)) {
    pruned[origin] = state;
  }
  return pruned;
}

function splitRulesForSync(settings: Settings): {
  syncPayload: Settings;
  overflowRuleCount: number;
} {
  const basePayload: Settings = { ...settings, siteRules: {} };
  const baseBytes = estimateUtf8Bytes({ [STORAGE_KEYS.settings]: basePayload });
  if (baseBytes >= SYNC_ITEM_LIMIT) {
    return {
      syncPayload: basePayload,
      overflowRuleCount: Object.keys(settings.siteRules).length,
    };
  }

  const entries = Object.entries(settings.siteRules).sort(
    (a, b) => b[1].updatedAt - a[1].updatedAt,
  );
  const fitRules: Record<string, SiteRule> = {};
  let overflowCount = 0;

  for (const [origin, rule] of entries) {
    const candidate: Settings = {
      ...basePayload,
      siteRules: { ...fitRules, [origin]: rule },
    };
    const bytes = estimateUtf8Bytes({ [STORAGE_KEYS.settings]: candidate });
    if (bytes <= SYNC_ITEM_LIMIT) {
      fitRules[origin] = rule;
    } else {
      overflowCount += 1;
    }
  }

  return {
    syncPayload: { ...basePayload, siteRules: fitRules },
    overflowRuleCount: overflowCount,
  };
}

export async function loadSettings(): Promise<Settings> {
  try {
    const [syncResult, localResult] = await Promise.all([
      chrome.storage.sync.get(STORAGE_KEYS.settings).catch(() => ({})),
      chrome.storage.local.get(STORAGE_KEYS.settingsFallback).catch(() => ({})),
    ]);

    const localRaw = (localResult as Record<string, unknown>)[STORAGE_KEYS.settingsFallback];
    const syncRaw = (syncResult as Record<string, unknown>)[STORAGE_KEYS.settings];

    // Prefer local fallback when present if it holds overflow rules or newer data.
    if (localRaw !== undefined) {
      return migrateSettings(localRaw);
    }
    if (syncRaw !== undefined) {
      return migrateSettings(syncRaw);
    }
  } catch {
    // Return defaults cleanly if storage APIs are unavailable.
  }
  return createDefaultSettings();
}

export async function saveSettings(settings: Settings): Promise<StorageStatus> {
  const normalized = migrateSettings(settings);
  const { syncPayload, overflowRuleCount } = splitRulesForSync(normalized);
  const syncBytes = estimateUtf8Bytes({ [STORAGE_KEYS.settings]: syncPayload });

  // Always update fast local mirror immediately so document_start reads stay instant.
  await chrome.storage.local.set({ [STORAGE_KEYS.settingsFallback]: normalized });

  let status: StorageStatus = {
    state: overflowRuleCount > 0 ? 'local-fallback' : 'synced',
    syncBytesUsed: syncBytes,
    syncQuotaBytes: SYNC_TOTAL_LIMIT,
    overflowRuleCount,
  };

  try {
    await chrome.storage.sync.set({ [STORAGE_KEYS.settings]: syncPayload });
  } catch (err) {
    status = {
      state: 'local-fallback',
      syncBytesUsed: syncBytes,
      syncQuotaBytes: SYNC_TOTAL_LIMIT,
      overflowRuleCount: Object.keys(normalized.siteRules).length,
      lastError: err instanceof Error ? err.message : 'Sync storage unavailable.',
    };
  }

  await chrome.storage.local.set({ [STORAGE_KEYS.storageMeta]: status });
  return status;
}

export async function getStorageStatus(): Promise<StorageStatus> {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEYS.storageMeta);
    const meta = (result as Record<string, unknown>)[STORAGE_KEYS.storageMeta] as
      StorageStatus | undefined;
    if (meta && typeof meta.state === 'string') return meta;
  } catch {
    // Ignore errors and return default synced status.
  }
  return {
    state: 'synced',
    syncBytesUsed: 0,
    syncQuotaBytes: SYNC_TOTAL_LIMIT,
    overflowRuleCount: 0,
  };
}

export async function loadOriginCache(): Promise<OriginCache> {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEYS.originCache);
    const raw = (result as Record<string, unknown>)[STORAGE_KEYS.originCache];
    if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
      return raw as OriginCache;
    }
  } catch {
    // Return empty cache gracefully.
  }
  return {};
}

export async function updateOriginCacheEntry(
  origin: string,
  detected: DetectionClassification,
  confidence: number,
): Promise<void> {
  try {
    const cache = await loadOriginCache();
    const entry: CachedOriginState = {
      detected,
      confidence: Math.min(1, Math.max(0, confidence)),
      updatedAt: Date.now(),
    };
    const next = pruneOriginCache({ ...cache, [origin]: entry });
    await chrome.storage.local.set({ [STORAGE_KEYS.originCache]: next });
  } catch {
    // Non-fatal cache write failure.
  }
}

export async function clearOriginCache(): Promise<void> {
  try {
    await chrome.storage.local.remove(STORAGE_KEYS.originCache);
  } catch {
    // Non-fatal.
  }
}
