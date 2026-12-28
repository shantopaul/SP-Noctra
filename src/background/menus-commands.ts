import { t } from '../shared/i18n';

export const CONTEXT_MENU_TOGGLE_ID = 'sp-noctra-toggle-site';
export const COMMAND_TOGGLE_SITE = 'toggle-site';

/**
 * Registers the minimal context menu item safely across service-worker restarts and updates.
 */
export function registerContextMenu(): void {
  try {
    chrome.contextMenus.removeAll(() => {
      // Read lastError to avoid unchecked runtime warnings.
      void chrome.runtime.lastError;
      chrome.contextMenus.create(
        {
          id: CONTEXT_MENU_TOGGLE_ID,
          title: t('contextMenuToggle', 'Toggle SP Noctra on this site'),
          contexts: ['page'],
          documentUrlPatterns: ['http://*/*', 'https://*/*'],
        },
        () => {
          void chrome.runtime.lastError;
        },
      );
    });
  } catch {
    // Ignore if contextMenus is unavailable.
  }
}

export function wireMenusAndCommands(onToggleTab: (tab: chrome.tabs.Tab) => Promise<void>): void {
  chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId !== CONTEXT_MENU_TOGGLE_ID || !tab) return;
    void onToggleTab(tab);
  });

  chrome.commands.onCommand.addListener((command) => {
    if (command !== COMMAND_TOGGLE_SITE) return;
    void chrome.tabs.query({ active: true, currentWindow: true }).then(([activeTab]) => {
      if (activeTab) void onToggleTab(activeTab);
    });
  });
}
