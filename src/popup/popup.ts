import { BRAND } from '../shared/brand';
import { t } from '../shared/i18n';
import { isScheduleActive } from '../shared/schedule';
import { createDefaultSettings, DEFAULT_COMFORT, sanitizeComfort } from '../shared/schema';
import { loadSettings, saveSettings } from '../shared/storage';
import { applyUiTheme } from '../shared/theme-vars';
import { THEME_IDS, THEMES } from '../shared/themes';
import type {
  ComfortSettings,
  GlobalMode,
  Settings,
  TabEngineState,
  ThemeId,
} from '../shared/types';
import { getHostname, isRestrictedUrl, normalizeOrigin } from '../shared/url';

let settings: Settings = createDefaultSettings();
let activeTabId: number | null = null;
let activeOrigin: string | null = null;
let activeRestricted = true;
let tabState: TabEngineState | null = null;
let persistTimer: number | null = null;

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing popup element: #${id}`);
  return el as T;
}

function showError(message: string | null): void {
  const banner = byId<HTMLParagraphElement>('error-banner');
  if (!message) {
    banner.hidden = true;
    banner.textContent = '';
    return;
  }
  banner.textContent = message;
  banner.hidden = false;
}

function applyLocalizedLabels(): void {
  document.title = t('popupTitle', BRAND.name);
  byId('brand-title').textContent = t('extName', BRAND.name);
  byId('brand-tagline').textContent = t('extTagline', BRAND.tagline);
  byId('mode-heading').textContent = t('popupModeLabel', 'Mode');
  byId('theme-heading').textContent = t('popupThemeLabel', 'Theme');
  byId('comfort-heading').textContent = t('popupComfortLabel', 'Eye comfort');
  byId('comfort-reset').textContent = t('popupReset', 'Reset');
  byId('label-brightness').textContent = t('popupBrightness', 'Brightness');
  byId('label-contrast').textContent = t('popupContrast', 'Contrast');
  byId('label-warmth').textContent = t('popupWarmth', 'Warmth');
  byId('label-dim-media').textContent = t('popupDimMedia', 'Dim media');
  byId('open-options').textContent = t('popupAllSettings', 'All settings');
  byId('shortcut-hint').textContent = BRAND.defaultShortcut;
}

function buildThemeSwatches(): void {
  const grid = byId('theme-grid');
  grid.replaceChildren();

  for (const id of THEME_IDS) {
    const palette = THEMES[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-swatch';
    btn.setAttribute('role', 'radio');
    btn.setAttribute('data-theme', id);
    btn.setAttribute('aria-checked', String(settings.themeId === id));
    btn.setAttribute('aria-label', palette.name);

    const bars = document.createElement('span');
    bars.className = 'swatch-bars';
    bars.setAttribute('aria-hidden', 'true');

    for (const color of [palette.base, palette.surface, palette.accent]) {
      const seg = document.createElement('span');
      seg.style.backgroundColor = color;
      bars.appendChild(seg);
    }

    const label = document.createElement('span');
    label.textContent = palette.shortName;

    btn.appendChild(bars);
    btn.appendChild(label);
    btn.addEventListener('click', () => void handleThemeSelect(id));
    grid.appendChild(btn);
  }
}

function renderSiteStatus(): void {
  const hostEl = byId('site-host');
  const chipEl = byId('state-chip');
  const noteEl = byId('status-note');
  const toggleBtn = byId<HTMLButtonElement>('site-toggle');
  const toggleLabel = byId('site-toggle-label');

  if (activeRestricted || !activeOrigin) {
    hostEl.textContent = 'Browser page';
    hostEl.title = '';
    chipEl.className = 'state-chip chip-restricted';
    chipEl.textContent = t('popupChipRestricted', 'Restricted');
    noteEl.textContent = t('popupSiteRestricted', 'Restricted browser page — cannot be themed.');
    toggleBtn.disabled = true;
    toggleBtn.setAttribute('aria-checked', 'false');
    toggleLabel.textContent = t('popupSiteToggleOff', 'Disabled on this site');
    return;
  }

  const hostname = getHostname(activeOrigin) ?? activeOrigin;
  hostEl.textContent = hostname;
  hostEl.title = activeOrigin;
  toggleBtn.disabled = false;

  const siteRule = settings.siteRules[activeOrigin];
  const isDisabledForSite = siteRule?.mode === 'never' || settings.globalMode === 'off';
  const isDarkOn = Boolean(tabState?.active) && !isDisabledForSite;

  toggleBtn.setAttribute(
    'aria-checked',
    String(!isDisabledForSite && (isDarkOn || siteRule?.mode !== 'never')),
  );

  if (siteRule?.mode === 'never') {
    toggleBtn.setAttribute('aria-checked', 'false');
    toggleLabel.textContent = t('popupSiteToggleOff', 'Disabled on this site');
  } else if (settings.globalMode === 'off' && siteRule?.mode !== 'always') {
    toggleBtn.setAttribute('aria-checked', 'false');
    toggleLabel.textContent = t('popupSiteToggleOff', 'Off globally');
  } else if (tabState?.active) {
    toggleBtn.setAttribute('aria-checked', 'true');
    toggleLabel.textContent = t('popupSiteToggleOn', 'Active on this site');
  } else if (tabState?.detected === 'dark') {
    toggleBtn.setAttribute('aria-checked', 'false');
    toggleLabel.textContent = 'Leave dark site untouched';
  } else {
    toggleBtn.setAttribute('aria-checked', 'true');
    toggleLabel.textContent = t('popupSiteToggleAuto', 'Auto for this site');
  }

  if (siteRule?.mode === 'never') {
    chipEl.className = 'state-chip chip-restricted';
    chipEl.textContent = 'Off';
    noteEl.textContent = 'Remembered off for this site.';
    return;
  }

  if (!tabState) {
    chipEl.className = 'state-chip chip-pending';
    chipEl.textContent = t('popupChipPending', 'Ready');
    noteEl.textContent = 'Reload tab once if opened before install.';
    return;
  }

  if (tabState.lowConfidence) {
    chipEl.className = 'state-chip chip-low';
    chipEl.textContent = t('popupChipLowConf', 'Low Confidence');
  } else if (tabState.detected === 'light') {
    chipEl.className = 'state-chip chip-light';
    chipEl.textContent = t('popupChipLight', 'Light');
  } else if (tabState.detected === 'dark') {
    chipEl.className = 'state-chip chip-dark';
    chipEl.textContent = t('popupChipDark', 'Already Dark');
  } else if (tabState.detected === 'mixed') {
    chipEl.className = 'state-chip chip-mixed';
    chipEl.textContent = t('popupChipMixed', 'Mixed');
  } else {
    chipEl.className = 'state-chip chip-pending';
    chipEl.textContent = t('popupChipPending', 'Ready');
  }

  noteEl.textContent = tabState.statusMessage || 'Ready.';
}

function renderModeSelection(): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>('#mode-group .seg-btn');
  for (const btn of Array.from(buttons)) {
    const mode = btn.getAttribute('data-mode');
    btn.setAttribute('aria-checked', String(mode === settings.globalMode));
  }
}

function renderThemeSelection(): void {
  const swatches = document.querySelectorAll<HTMLButtonElement>('#theme-grid .theme-swatch');
  for (const swatch of Array.from(swatches)) {
    const id = swatch.getAttribute('data-theme');
    swatch.setAttribute('aria-checked', String(id === settings.themeId));
  }
  applyUiTheme(document, settings.themeId, settings.comfort);
}

function renderComfortSliders(): void {
  const c = settings.comfort;
  byId<HTMLInputElement>('slider-brightness').value = String(c.brightness);
  byId<HTMLInputElement>('slider-contrast').value = String(c.contrast);
  byId<HTMLInputElement>('slider-warmth').value = String(c.warmth);
  byId<HTMLInputElement>('slider-dim-media').value = String(c.dimMedia);

  byId('val-brightness').textContent = `${c.brightness}%`;
  byId('val-contrast').textContent = `${c.contrast}%`;
  byId('val-warmth').textContent = `${c.warmth}%`;
  byId('val-dim-media').textContent = `${c.dimMedia}%`;
}

async function broadcastToTabs(targetActiveOnly: boolean): Promise<void> {
  const scheduleActive = isScheduleActive(settings.schedule);
  const message = { type: 'SPN_APPLY_STATE' as const, settings, scheduleActive };

  try {
    const tabs =
      targetActiveOnly && activeTabId !== null
        ? [{ id: activeTabId }]
        : await chrome.tabs.query({});

    await Promise.all(
      tabs.map(async (tab) => {
        if (typeof tab.id !== 'number') return;
        try {
          const resp = (await chrome.tabs.sendMessage(tab.id, message)) as
            { ok?: boolean; tabState?: TabEngineState } | undefined;
          if (tab.id === activeTabId && resp?.ok && resp.tabState) {
            tabState = resp.tabState;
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

function schedulePersist(): void {
  if (persistTimer !== null) {
    window.clearTimeout(persistTimer);
  }
  persistTimer = window.setTimeout(() => {
    persistTimer = null;
    void saveSettings(settings).catch(() => {
      showError('Could not save settings to browser storage.');
    });
  }, 120);
}

async function handleSiteToggle(): Promise<void> {
  if (activeRestricted || !activeOrigin) return;
  showError(null);

  const currentRule = settings.siteRules[activeOrigin];
  const isCurrentlyDisabled = currentRule?.mode === 'never';
  const isCurrentlyActive = Boolean(tabState?.active);

  if (isCurrentlyDisabled) {
    // User explicitly turned it back ON: force always if global mode is Off or site is dark.
    if (settings.globalMode === 'off' || tabState?.detected === 'dark') {
      settings.siteRules[activeOrigin] = {
        ...currentRule,
        origin: activeOrigin,
        mode: 'always',
        updatedAt: Date.now(),
      };
    } else {
      delete settings.siteRules[activeOrigin];
    }
  } else if (isCurrentlyActive || currentRule?.mode === 'always') {
    settings.siteRules[activeOrigin] = {
      ...currentRule,
      origin: activeOrigin,
      mode: 'never',
      updatedAt: Date.now(),
    };
  } else {
    settings.siteRules[activeOrigin] = {
      ...currentRule,
      origin: activeOrigin,
      mode: 'always',
      updatedAt: Date.now(),
    };
  }

  await saveSettings(settings);
  await broadcastToTabs(true);
  renderSiteStatus();
}

async function handleModeSelect(mode: GlobalMode): Promise<void> {
  if (settings.globalMode === mode) return;
  showError(null);
  settings.globalMode = mode;
  renderModeSelection();
  await saveSettings(settings);
  await broadcastToTabs(false);
  renderSiteStatus();
}

async function handleThemeSelect(themeId: ThemeId): Promise<void> {
  if (settings.themeId === themeId) return;
  showError(null);
  settings.themeId = themeId;
  renderThemeSelection();
  await saveSettings(settings);
  await broadcastToTabs(false);
}

function handleComfortInput(): void {
  const next: ComfortSettings = sanitizeComfort({
    brightness: Number(byId<HTMLInputElement>('slider-brightness').value),
    contrast: Number(byId<HTMLInputElement>('slider-contrast').value),
    warmth: Number(byId<HTMLInputElement>('slider-warmth').value),
    dimMedia: Number(byId<HTMLInputElement>('slider-dim-media').value),
  });
  settings.comfort = next;
  renderComfortSliders();
  applyUiTheme(document, settings.themeId, next);
  void broadcastToTabs(false);
  schedulePersist();
}

async function handleComfortReset(): Promise<void> {
  settings.comfort = { ...DEFAULT_COMFORT };
  renderComfortSliders();
  applyUiTheme(document, settings.themeId, settings.comfort);
  await saveSettings(settings);
  await broadcastToTabs(false);
}

function wireEvents(): void {
  byId('site-toggle').addEventListener('click', () => void handleSiteToggle());

  const modeBtns = document.querySelectorAll<HTMLButtonElement>('#mode-group .seg-btn');
  for (const btn of Array.from(modeBtns)) {
    const mode = btn.getAttribute('data-mode') as GlobalMode | null;
    if (mode) {
      btn.addEventListener('click', () => void handleModeSelect(mode));
    }
  }

  for (const id of ['slider-brightness', 'slider-contrast', 'slider-warmth', 'slider-dim-media']) {
    byId(id).addEventListener('input', handleComfortInput);
  }

  byId('comfort-reset').addEventListener('click', () => void handleComfortReset());

  byId('open-options').addEventListener('click', () => {
    void chrome.runtime.openOptionsPage();
  });
}

async function queryActiveTabState(): Promise<void> {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || typeof tab.id !== 'number') return;
    activeTabId = tab.id;
    activeRestricted = isRestrictedUrl(tab.url);
    activeOrigin = activeRestricted ? null : normalizeOrigin(tab.url ?? '');

    if (!activeRestricted) {
      try {
        const resp = (await chrome.tabs.sendMessage(tab.id, {
          type: 'SPN_QUERY_ENGINE_STATE',
        })) as { ok?: boolean; tabState?: TabEngineState } | undefined;
        if (resp?.ok && resp.tabState) {
          tabState = resp.tabState;
        }
      } catch {
        tabState = null;
      }
    }
  } catch {
    activeRestricted = true;
    activeOrigin = null;
  }
}

async function init(): Promise<void> {
  applyLocalizedLabels();
  settings = await loadSettings();
  buildThemeSwatches();
  renderModeSelection();
  renderThemeSelection();
  renderComfortSliders();
  await queryActiveTabState();
  renderSiteStatus();
  wireEvents();
}

void init();
