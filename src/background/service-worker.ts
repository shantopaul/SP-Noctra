import { isExtensionMessage } from '../shared/messages';
import { isScheduleActive } from '../shared/schedule';
import { createDefaultSettings, migrateSettings, sanitizePartialComfort } from '../shared/schema';
import {
  clearOriginCache,
  getStorageStatus,
  loadSettings,
  saveSettings,
  STORAGE_KEYS,
  updateOriginCacheEntry,
} from '../shared/storage';
import type { Settings, TabEngineState } from '../shared/types';
import { isRestrictedUrl, normalizeOrigin } from '../shared/url';
import { deriveIconState, setTabIconState } from './icon-manager';
import { registerContextMenu, wireMenusAndCommands } from './menus-commands';
import { isScheduleAlarm, syncScheduleAlarm } from './scheduler';

async function broadcastSettings(settings: Settings, targetTabId?: number): Promise<void> {
  const scheduleActive = isScheduleActive(settings.schedule);
  const message = { type: 'SPN_APPLY_STATE' as const, settings, scheduleActive };

  try {
    const tabs = targetTabId !== undefined ? [{ id: targetTabId }] : await chrome.tabs.query({});

    await Promise.all(
      tabs.map(async (tab) => {
        if (typeof tab.id !== 'number') return;
        try {
          const resp = (await chrome.tabs.sendMessage(tab.id, message)) as
            { ok?: boolean; tabState?: TabEngineState } | undefined;
          if (resp?.ok && resp.tabState) {
            await setTabIconState(tab.id, resp.tabState.iconState, resp.tabState.statusMessage);
          }
        } catch {
          // Tab has no content script (restricted page or pre-install tab).
        }
      }),
    );
  } catch {
    // Ignore tabs query errors.
  }
}

async function refreshTabIcon(tabId: number, url?: string): Promise<void> {
  if (isRestrictedUrl(url)) {
    await setTabIconState(tabId, 'inactive', 'Restricted browser page');
    return;
  }

  try {
    const resp = (await chrome.tabs.sendMessage(tabId, {
      type: 'SPN_QUERY_ENGINE_STATE',
    })) as { ok?: boolean; tabState?: TabEngineState } | undefined;
    if (resp?.ok && resp.tabState) {
      await setTabIconState(tabId, resp.tabState.iconState, resp.tabState.statusMessage);
      return;
    }
  } catch {
    // Fallback to deriving icon state from stored settings below.
  }

  const settings = await loadSettings();
  const origin = url ? normalizeOrigin(url) : null;
  const rule = origin ? settings.siteRules[origin] : undefined;
  const state = deriveIconState({
    restricted: false,
    active: false,
    siteDisabled: rule?.mode === 'never',
    globalOff: settings.globalMode === 'off' && rule?.mode !== 'always',
  });
  await setTabIconState(tabId, state);
}

async function toggleSiteForTab(tab: chrome.tabs.Tab): Promise<void> {
  if (typeof tab.id !== 'number' || isRestrictedUrl(tab.url)) return;
  const origin = normalizeOrigin(tab.url ?? '');
  if (!origin) return;

  const settings = await loadSettings();
  const currentRule = settings.siteRules[origin];
  let currentlyActive = false;
  let detectedDark = false;

  try {
    const resp = (await chrome.tabs.sendMessage(tab.id, {
      type: 'SPN_QUERY_ENGINE_STATE',
    })) as { ok?: boolean; tabState?: TabEngineState } | undefined;
    if (resp?.ok && resp.tabState) {
      currentlyActive = resp.tabState.active;
      detectedDark = resp.tabState.detected === 'dark';
    }
  } catch {
    // Proceed based on stored rule.
  }

  if (currentRule?.mode === 'never') {
    if (settings.globalMode === 'off' || detectedDark) {
      settings.siteRules[origin] = {
        ...currentRule,
        origin,
        mode: 'always',
        updatedAt: Date.now(),
      };
    } else {
      delete settings.siteRules[origin];
    }
  } else if (currentlyActive || currentRule?.mode === 'always') {
    settings.siteRules[origin] = {
      ...currentRule,
      origin,
      mode: 'never',
      updatedAt: Date.now(),
    };
  } else {
    settings.siteRules[origin] = {
      ...currentRule,
      origin,
      mode: 'always',
      updatedAt: Date.now(),
    };
  }

  await saveSettings(settings);
  await broadcastSettings(settings, tab.id);
}

// Install / Upgrade lifecycle: run versioned migrations without wiping user preferences.
chrome.runtime.onInstalled.addListener(() => {
  void (async () => {
    const current = await loadSettings();
    const migrated = migrateSettings(current);
    await saveSettings(migrated);
    await syncScheduleAlarm(migrated);
    registerContextMenu();
  })();
});

// Browser startup: restore schedule boundary alarm and context menu.
chrome.runtime.onStartup.addListener(() => {
  void (async () => {
    const settings = await loadSettings();
    await syncScheduleAlarm(settings);
    registerContextMenu();
  })();
});

// React to schedule boundary wakeups (including overnight midnight transitions).
chrome.alarms.onAlarm.addListener((alarm) => {
  if (!isScheduleAlarm(alarm)) return;
  void (async () => {
    const settings = await loadSettings();
    await syncScheduleAlarm(settings);
    await broadcastSettings(settings);
  })();
});

// Keep schedule alarm in sync whenever settings are updated directly by Popup/Options.
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && STORAGE_KEYS.settingsFallback in changes) {
    void loadSettings().then((settings) => syncScheduleAlarm(settings));
  }
});

// Keep toolbar icon state accurate across tab switches and page loads.
chrome.tabs.onActivated.addListener(({ tabId }) => {
  void chrome.tabs
    .get(tabId)
    .then((tab) => refreshTabIcon(tabId, tab.url))
    .catch(() => {
      // Tab closed.
    });
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    void refreshTabIcon(tabId, tab.url);
  }
});

// Context menu & Alt+Shift+D command.
wireMenusAndCommands(toggleSiteForTab);

// Typed & validated runtime message router.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!isExtensionMessage(message)) return false;

  void (async () => {
    switch (message.type) {
      case 'SPN_GET_SETTINGS': {
        const settings = await loadSettings();
        sendResponse({ ok: true, settings });
        break;
      }
      case 'SPN_GET_STORAGE_STATUS': {
        const storageStatus = await getStorageStatus();
        sendResponse({ ok: true, storageStatus });
        break;
      }
      case 'SPN_REPORT_DETECTION': {
        await updateOriginCacheEntry(message.origin, message.detected, message.confidence);
        if (typeof sender.tab?.id === 'number') {
          const settings = await loadSettings();
          const rule = settings.siteRules[message.origin];
          const state = deriveIconState({
            restricted: false,
            active: message.active,
            siteDisabled: rule?.mode === 'never',
            globalOff: settings.globalMode === 'off' && rule?.mode !== 'always',
          });
          await setTabIconState(sender.tab.id, state, message.statusMessage);
        }
        sendResponse({ ok: true });
        break;
      }
      case 'SPN_TOGGLE_SITE': {
        if (typeof message.tabId === 'number') {
          const tab = await chrome.tabs.get(message.tabId).catch(() => null);
          if (tab) await toggleSiteForTab(tab);
        }
        sendResponse({ ok: true });
        break;
      }
      case 'SPN_SET_GLOBAL_MODE': {
        const settings = await loadSettings();
        settings.globalMode = message.mode;
        const storageStatus = await saveSettings(settings);
        await syncScheduleAlarm(settings);
        await broadcastSettings(settings);
        sendResponse({ ok: true, settings, storageStatus });
        break;
      }
      case 'SPN_SET_THEME': {
        const settings = await loadSettings();
        if (message.origin) {
          const rule = settings.siteRules[message.origin] ?? {
            origin: message.origin,
            updatedAt: Date.now(),
          };
          rule.themeId = message.themeId;
          rule.updatedAt = Date.now();
          settings.siteRules[message.origin] = rule;
        } else {
          settings.themeId = message.themeId;
        }
        const storageStatus = await saveSettings(settings);
        await broadcastSettings(settings);
        sendResponse({ ok: true, settings, storageStatus });
        break;
      }
      case 'SPN_SET_COMFORT': {
        const settings = await loadSettings();
        const sanitized = sanitizePartialComfort(message.comfort);
        if (sanitized) {
          if (message.origin) {
            const rule = settings.siteRules[message.origin] ?? {
              origin: message.origin,
              updatedAt: Date.now(),
            };
            rule.comfort = { ...rule.comfort, ...sanitized };
            rule.updatedAt = Date.now();
            settings.siteRules[message.origin] = rule;
          } else {
            settings.comfort = { ...settings.comfort, ...sanitized };
          }
        }
        const storageStatus = await saveSettings(settings);
        await broadcastSettings(settings);
        sendResponse({ ok: true, settings, storageStatus });
        break;
      }
      case 'SPN_SET_SITE_MODE': {
        const settings = await loadSettings();
        const origin = normalizeOrigin(message.origin);
        if (!origin) {
          sendResponse({ ok: false, error: 'Invalid origin.' });
          return;
        }
        settings.siteRules[origin] = {
          ...settings.siteRules[origin],
          origin,
          mode: message.mode,
          updatedAt: Date.now(),
        };
        const storageStatus = await saveSettings(settings);
        await broadcastSettings(settings);
        sendResponse({ ok: true, settings, storageStatus });
        break;
      }
      case 'SPN_DELETE_SITE_RULE': {
        const settings = await loadSettings();
        delete settings.siteRules[message.origin];
        const storageStatus = await saveSettings(settings);
        await broadcastSettings(settings);
        sendResponse({ ok: true, settings, storageStatus });
        break;
      }
      case 'SPN_CLEAR_SITE_RULES': {
        const settings = await loadSettings();
        settings.siteRules = {};
        const storageStatus = await saveSettings(settings);
        await broadcastSettings(settings);
        sendResponse({ ok: true, settings, storageStatus });
        break;
      }
      case 'SPN_UPDATE_SETTINGS': {
        const settings = migrateSettings(message.settings);
        const storageStatus = await saveSettings(settings);
        await syncScheduleAlarm(settings);
        await broadcastSettings(settings);
        sendResponse({ ok: true, settings, storageStatus });
        break;
      }
      case 'SPN_RESET_SETTINGS': {
        const settings = createDefaultSettings();
        await clearOriginCache();
        const storageStatus = await saveSettings(settings);
        await syncScheduleAlarm(settings);
        await broadcastSettings(settings);
        sendResponse({ ok: true, settings, storageStatus });
        break;
      }
      default:
        sendResponse({ ok: false, error: 'Unhandled message type.' });
    }
  })().catch((err) => {
    sendResponse({
      ok: false,
      error: err instanceof Error ? err.message : 'Internal background error.',
    });
  });

  return true;
});
