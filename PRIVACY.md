# Privacy Policy — SP Noctra

**Last updated:** 2026-12-28  
**Product:** SP Noctra — Premium Dark Mode for Every Website (`v1.0.0`)

SP Noctra is built to be **private by design**. Everything runs **100% locally** inside your browser.

## What Data SP Noctra Collects
**None.** SP Noctra does **not**:
- collect, transmit, or sell personal data or browsing history;
- use analytics, telemetry, crash reporting, ads, or cookies;
- load remote scripts, fonts, or assets;
- make any external network requests.

## What Data Is Stored Locally in Your Browser
SP Noctra stores only the preferences required for core functionality using standard browser extension storage:
- **`chrome.storage.sync`** *(when available and within quota)*: Your global mode, schedule window, selected theme, eye-comfort slider values, and explicit per-site rules (e.g., origins you disabled or customized). This syncs only through your browser's own built-in account sync if you have sync enabled — SP Noctra has no servers.
- **`chrome.storage.local`**: A local mirror of your settings (for fast reads and sync-quota overflow fallback) plus a bounded origin detection cache (`light` / `dark` / `mixed` + confidence score, capped at 1,000 origins) so repeat visits open without a white flash.

## Deleting or Exporting Your Data
- Open **SP Noctra → All settings** to view, edit, search, or delete individual site rules, export your settings as JSON, clear all site rules, or reset all settings and cached detections.
- Uninstalling SP Noctra immediately removes all extension-stored data from your browser.

## Permissions
See [README.md](README.md#permissions-justification) for an exact plain-language explanation of every Manifest V3 permission requested.
