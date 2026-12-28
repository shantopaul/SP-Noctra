import { BRAND } from '../shared/brand';
import { t } from '../shared/i18n';
import { formatScheduleSummary, isScheduleActive, isValidTimeString } from '../shared/schedule';
import {
  createDefaultSettings,
  DEFAULT_COMFORT,
  parseImportedSettings,
  sanitizeComfort,
  serializeSettingsForExport,
} from '../shared/schema';
import {
  clearOriginCache,
  getStorageStatus,
  loadOriginCache,
  loadSettings,
  saveSettings,
} from '../shared/storage';
import { applyUiTheme } from '../shared/theme-vars';
import { THEME_IDS, THEMES } from '../shared/themes';
import type {
  ComfortSettings,
  GlobalMode,
  OriginCache,
  Settings,
  SiteMode,
  StorageStatus,
  ThemeId,
} from '../shared/types';
import { normalizeOrigin } from '../shared/url';

const MODE_DESCRIPTIONS: Readonly<Record<GlobalMode, string>> = {
  auto: 'Detects each website automatically. Light sites get layered dark; already-dark sites stay untouched.',
  always: 'Applies the selected dark theme to every website, including already-dark ones.',
  system:
    'Follows your OS dark/light preference. Converts light sites only while your system is dark.',
  schedule:
    'Active only inside your scheduled hours below. Windows crossing midnight are supported.',
  off: 'Disabled globally. Per-site "Always Dark" rules still apply if set.',
};

let settings: Settings = createDefaultSettings();
let originCache: OriginCache = {};
let searchQuery = '';
let persistTimer: number | null = null;
let feedbackTimer: number | null = null;

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing options element: #${id}`);
  return el as T;
}

function showFeedback(message: string, kind: 'success' | 'error' = 'success'): void {
  const el = byId('feedback-banner');
  el.textContent = message;
  el.setAttribute('data-kind', kind);
  el.hidden = false;

  if (feedbackTimer !== null) window.clearTimeout(feedbackTimer);
  feedbackTimer = window.setTimeout(() => {
    el.hidden = true;
    feedbackTimer = null;
  }, 4500);
}

async function broadcastSettingsToAllTabs(): Promise<void> {
  const scheduleActive = isScheduleActive(settings.schedule);
  const message = { type: 'SPN_APPLY_STATE' as const, settings, scheduleActive };
  try {
    const tabs = await chrome.tabs.query({});
    await Promise.all(
      tabs.map(async (tab) => {
        if (typeof tab.id !== 'number') return;
        try {
          await chrome.tabs.sendMessage(tab.id, message);
        } catch {
          // Tab has no content script (restricted page or pre-install tab).
        }
      }),
    );
  } catch {
    // Ignore tabs query failure.
  }
}

function updateStoragePill(status: StorageStatus): void {
  const pill = byId('storage-status-pill');
  if (status.state === 'synced') {
    pill.textContent = 'Synced';
    pill.className = 'pill pill-muted';
    pill.title = `Using ${status.syncBytesUsed} / ${status.syncQuotaBytes} bytes in sync storage`;
  } else {
    pill.textContent =
      status.overflowRuleCount > 0
        ? `Local fallback (${status.overflowRuleCount} overflow)`
        : 'Local fallback';
    pill.className = 'pill pill-warning';
    pill.title = status.lastError ?? 'Settings are safely stored locally.';
  }
}

async function persistAndBroadcast(): Promise<void> {
  const status = await saveSettings(settings);
  updateStoragePill(status);
  await broadcastSettingsToAllTabs();
}

function schedulePersist(): void {
  if (persistTimer !== null) window.clearTimeout(persistTimer);
  persistTimer = window.setTimeout(() => {
    persistTimer = null;
    void saveSettings(settings)
      .then((status) => updateStoragePill(status))
      .catch(() => showFeedback('Could not save settings to browser storage.', 'error'));
  }, 150);
}

function openConfirmDialog(title: string, message: string, acceptLabel: string): Promise<boolean> {
  const dialog = byId<HTMLDialogElement>('confirm-dialog');
  byId('confirm-title').textContent = title;
  byId('confirm-message').textContent = message;
  byId('confirm-accept-btn').textContent = acceptLabel;

  return new Promise((resolve) => {
    const onClose = () => {
      dialog.removeEventListener('close', onClose);
      resolve(dialog.returnValue === 'confirm');
    };
    dialog.addEventListener('close', onClose);
    dialog.showModal();
  });
}

function renderModeAndSchedule(): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>('#mode-group .seg-btn');
  for (const btn of Array.from(buttons)) {
    btn.setAttribute('aria-checked', String(btn.getAttribute('data-mode') === settings.globalMode));
  }
  byId('mode-explanation').textContent = MODE_DESCRIPTIONS[settings.globalMode];

  byId<HTMLInputElement>('schedule-start').value = settings.schedule.start;
  byId<HTMLInputElement>('schedule-end').value = settings.schedule.end;

  const summaryEl = byId('schedule-summary');
  if (settings.schedule.start === settings.schedule.end) {
    summaryEl.textContent = 'Start and end are equal — schedule window is currently inactive.';
  } else {
    const activeNow = isScheduleActive(settings.schedule) ? 'active now' : 'inactive now';
    summaryEl.textContent = `Window: ${formatScheduleSummary(settings.schedule)} · ${activeNow}`;
  }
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

    const bars = document.createElement('span');
    bars.className = 'swatch-bars';
    bars.setAttribute('aria-hidden', 'true');
    for (const color of [palette.base, palette.surface, palette.accent]) {
      const seg = document.createElement('span');
      seg.style.backgroundColor = color;
      bars.appendChild(seg);
    }

    const label = document.createElement('span');
    label.textContent = palette.name;

    btn.appendChild(bars);
    btn.appendChild(label);
    btn.addEventListener('click', () => {
      settings.themeId = id;
      renderThemeSelection();
      void persistAndBroadcast();
    });
    grid.appendChild(btn);
  }
}

function renderThemeSelection(): void {
  const swatches = document.querySelectorAll<HTMLButtonElement>('#theme-grid .theme-swatch');
  for (const swatch of Array.from(swatches)) {
    swatch.setAttribute(
      'aria-checked',
      String(swatch.getAttribute('data-theme') === settings.themeId),
    );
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

function createModeSelect(origin: string, currentMode: SiteMode | undefined): HTMLSelectElement {
  const select = document.createElement('select');
  select.className = 'select-input';
  select.setAttribute('aria-label', `Mode override for ${origin}`);

  const options: ReadonlyArray<{ value: SiteMode; label: string }> = [
    { value: 'auto', label: 'Auto' },
    { value: 'always', label: 'Always Dark' },
    { value: 'never', label: 'Never Dark' },
  ];
  for (const opt of options) {
    const el = document.createElement('option');
    el.value = opt.value;
    el.textContent = opt.label;
    el.selected = (currentMode ?? 'auto') === opt.value;
    select.appendChild(el);
  }

  select.addEventListener('change', () => {
    const rule = settings.siteRules[origin];
    if (!rule) return;
    rule.mode = select.value as SiteMode;
    rule.updatedAt = Date.now();
    void persistAndBroadcast();
  });

  return select;
}

function createThemeSelect(origin: string, currentTheme: ThemeId | undefined): HTMLSelectElement {
  const select = document.createElement('select');
  select.className = 'select-input';
  select.setAttribute('aria-label', `Theme override for ${origin}`);

  const defaultOpt = document.createElement('option');
  defaultOpt.value = '';
  defaultOpt.textContent = 'Global default';
  defaultOpt.selected = currentTheme === undefined;
  select.appendChild(defaultOpt);

  for (const id of THEME_IDS) {
    const el = document.createElement('option');
    el.value = id;
    el.textContent = THEMES[id].name;
    el.selected = currentTheme === id;
    select.appendChild(el);
  }

  select.addEventListener('change', () => {
    const rule = settings.siteRules[origin];
    if (!rule) return;
    if (select.value === '') {
      delete rule.themeId;
    } else {
      rule.themeId = select.value as ThemeId;
    }
    rule.updatedAt = Date.now();
    void persistAndBroadcast();
  });

  return select;
}

function renderRulesTable(): void {
  const tbody = byId('rules-tbody');
  const emptyEl = byId('rules-empty');
  const clearBtn = byId<HTMLButtonElement>('clear-rules-btn');

  tbody.replaceChildren();

  const allEntries = Object.values(settings.siteRules).sort((a, b) => b.updatedAt - a.updatedAt);
  clearBtn.disabled = allEntries.length === 0;

  const q = searchQuery.trim().toLowerCase();
  const filtered = q
    ? allEntries.filter((rule) => rule.origin.toLowerCase().includes(q))
    : allEntries;

  if (filtered.length === 0) {
    emptyEl.hidden = false;
    emptyEl.textContent =
      allEntries.length === 0
        ? 'No per-site rules yet. Toggle a site from the popup or add one above.'
        : `No rules match "${searchQuery}".`;
    return;
  }

  emptyEl.hidden = true;

  for (const rule of filtered) {
    const tr = document.createElement('tr');

    const originTd = document.createElement('td');
    const originSpan = document.createElement('span');
    originSpan.className = 'rule-origin';
    originSpan.textContent = rule.origin;
    originTd.appendChild(originSpan);

    const detectedTd = document.createElement('td');
    const cached = originCache[rule.origin];
    const detectedPill = document.createElement('span');
    detectedPill.className = 'pill pill-muted';
    detectedPill.textContent = cached ? cached.detected : '—';
    detectedTd.appendChild(detectedPill);

    const modeTd = document.createElement('td');
    modeTd.appendChild(createModeSelect(rule.origin, rule.mode));

    const themeTd = document.createElement('td');
    themeTd.appendChild(createThemeSelect(rule.origin, rule.themeId));

    const actionTd = document.createElement('td');
    actionTd.className = 'col-actions';
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger-ghost';
    deleteBtn.textContent = 'Delete';
    deleteBtn.setAttribute('aria-label', `Delete rule for ${rule.origin}`);
    deleteBtn.addEventListener('click', () => {
      delete settings.siteRules[rule.origin];
      renderRulesTable();
      void persistAndBroadcast();
    });
    actionTd.appendChild(deleteBtn);

    tr.append(originTd, detectedTd, modeTd, themeTd, actionTd);
    tbody.appendChild(tr);
  }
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
  void broadcastSettingsToAllTabs();
  schedulePersist();
}

function handleExport(): void {
  const json = serializeSettingsForExport(settings);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sp-noctra-settings-v${BRAND.version}.json`;
  link.click();
  URL.revokeObjectURL(url);
  showFeedback('Settings exported to JSON.');
}

async function handleImportFile(file: File): Promise<void> {
  try {
    const text = await file.text();
    const parsed = parseImportedSettings(text);
    if (!parsed.ok) {
      showFeedback(`Import failed: ${parsed.error}`, 'error');
      return;
    }
    settings = parsed.settings;
    renderAll();
    await persistAndBroadcast();
    showFeedback(`Imported settings with ${parsed.ruleCount} site rule(s).`);
  } catch {
    showFeedback('Could not read the selected file.', 'error');
  }
}

function renderAll(): void {
  renderModeAndSchedule();
  renderThemeSelection();
  renderComfortSliders();
  renderRulesTable();
}

function wireEvents(): void {
  // Global mode
  for (const btn of Array.from(
    document.querySelectorAll<HTMLButtonElement>('#mode-group .seg-btn'),
  )) {
    const mode = btn.getAttribute('data-mode') as GlobalMode | null;
    if (!mode) continue;
    btn.addEventListener('click', () => {
      settings.globalMode = mode;
      renderModeAndSchedule();
      void persistAndBroadcast();
    });
  }

  // Schedule pickers
  const onScheduleChange = () => {
    const start = byId<HTMLInputElement>('schedule-start').value;
    const end = byId<HTMLInputElement>('schedule-end').value;
    if (!isValidTimeString(start) || !isValidTimeString(end)) return;
    settings.schedule = { start, end };
    renderModeAndSchedule();
    void persistAndBroadcast();
  };
  byId('schedule-start').addEventListener('change', onScheduleChange);
  byId('schedule-end').addEventListener('change', onScheduleChange);

  // Eye comfort sliders + reset
  for (const id of ['slider-brightness', 'slider-contrast', 'slider-warmth', 'slider-dim-media']) {
    byId(id).addEventListener('input', handleComfortInput);
  }
  byId('comfort-reset').addEventListener('click', () => {
    settings.comfort = { ...DEFAULT_COMFORT };
    renderComfortSliders();
    applyUiTheme(document, settings.themeId, settings.comfort);
    void persistAndBroadcast();
    showFeedback('Eye comfort settings reset to defaults.');
  });

  // Rules search
  byId<HTMLInputElement>('rules-search').addEventListener('input', (event) => {
    searchQuery = (event.target as HTMLInputElement).value;
    renderRulesTable();
  });

  // Add site rule form
  byId<HTMLFormElement>('add-rule-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = byId<HTMLInputElement>('new-rule-origin');
    const modeSelect = byId<HTMLSelectElement>('new-rule-mode');
    const raw = input.value.trim();
    const withScheme = raw && !raw.includes('://') ? `https://${raw}` : raw;
    const origin = normalizeOrigin(withScheme);

    if (!origin) {
      showFeedback('Enter a valid http(s) site origin (for example https://example.com).', 'error');
      return;
    }

    settings.siteRules[origin] = {
      origin,
      mode: modeSelect.value as SiteMode,
      updatedAt: Date.now(),
    };
    input.value = '';
    renderRulesTable();
    void persistAndBroadcast();
    showFeedback(`Saved rule for ${origin}.`);
  });

  // Clear all rules
  byId('clear-rules-btn').addEventListener('click', async () => {
    const count = Object.keys(settings.siteRules).length;
    if (count === 0) return;
    const confirmed = await openConfirmDialog(
      'Clear all site rules?',
      `This will remove all ${count} saved per-site override(s). Global settings will stay intact.`,
      'Clear rules',
    );
    if (!confirmed) return;
    settings.siteRules = {};
    renderRulesTable();
    await persistAndBroadcast();
    showFeedback('All per-site rules cleared.');
  });

  // Backup export / import
  byId('export-btn').addEventListener('click', handleExport);

  const fileInput = byId<HTMLInputElement>('import-file-input');
  byId('import-btn').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (file) void handleImportFile(file);
  });

  // Reset all settings
  byId('reset-all-btn').addEventListener('click', async () => {
    const confirmed = await openConfirmDialog(
      'Reset all settings?',
      'This will restore defaults for mode, schedule, theme, eye comfort, and remove all site rules and cached detections.',
      'Reset everything',
    );
    if (!confirmed) return;
    settings = createDefaultSettings();
    originCache = {};
    await clearOriginCache();
    renderAll();
    await persistAndBroadcast();
    showFeedback('All SP Noctra settings reset to defaults.');
  });

  // Shortcut settings link
  byId('open-shortcuts-btn').addEventListener('click', () => {
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }).catch(() => {
      showFeedback('Open chrome://extensions/shortcuts to customize the shortcut.', 'error');
    });
  });
}

async function init(): Promise<void> {
  document.title = t('optionsTitle', `${BRAND.name} — Settings`);
  byId('options-title').textContent = t('extName', BRAND.name);
  byId('options-tagline').textContent = t('extTagline', BRAND.tagline);
  byId('version-pill').textContent = `v${BRAND.version}`;
  byId('privacy-summary').textContent = BRAND.privacySummary;

  const [loadedSettings, loadedCache, status] = await Promise.all([
    loadSettings(),
    loadOriginCache(),
    getStorageStatus(),
  ]);
  settings = loadedSettings;
  originCache = loadedCache;

  buildThemeSwatches();
  renderAll();
  updateStoragePill(status);
  wireEvents();
}

void init();
