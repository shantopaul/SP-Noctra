# Architecture — SP Noctra

**Product:** SP Noctra — Premium Dark Mode for Every Website  
**Version:** 1.0.0  
**Architecture Style:** Lightweight Zero-Dependency MV3 Content Engine + Reactive Vanilla TypeScript UI  

---

## 1. Tech Stack

| Layer | Choice | Rationale |
| :--- | :--- | :--- |
| **Extension Standard** | Manifest V3 (`manifest.json`) | Required for Chrome, Edge, and Brave; service worker lifecycle, strict CSP, `chrome.alarms`, `chrome.commands`. |
| **Language** | TypeScript (`strict: true`) | Compile-time safety across typed messages, color math, detection signals, and schema migrations. |
| **Runtime Dependencies** | **Zero** (preferred) | Keeps `document_start` injection tiny, fast, and auditable. No React/Vue/heavy frameworks in content scripts or popup/options UI. |
| **Build Tool** | Vite (+ multi-entry config for MV3) | Fast builds, deterministic bundling, clean `dist/` output, and packaged `.zip` archive via single `npm run build`. |
| **Unit Testing** | Vitest | Fast TypeScript-native tests for color parsing, contrast math, luminance, detection scoring, migrations, and schedules. |
| **E2E Testing** | Playwright (Chromium) | Real browser verification against local HTML fixture pages (white-flash check, contrast checks, toggle reversal, Shadow DOM, iframes, SPA). |
| **Linting & Formatting** | ESLint (flat config, TS strict) + Prettier | Consistent style and static safety checks via `npm run lint`. |
| **Internationalization** | `chrome.i18n` (`_locales/en/messages.json`) | Native browser localization with zero runtime library cost. |
| **Styling (Extension UI)** | Vanilla CSS + Custom Properties | Direct binding to active theme tokens (`--noctra-base`, `--noctra-surface`, etc.) for instant zero-overhead theme switching. |
| **Icons** | Source SVGs + Node PNG rasterizer script | Produces exact crisp `16`, `32`, `48`, `128` PNGs and active/inactive/disabled variants. |

---

## 2. High-Level System Architecture

SP Noctra operates across **four isolated browser contexts** communicating strictly via validated, typed `chrome.runtime` / `chrome.tabs` messages and shared `chrome.storage` schemas.

```mermaid
flowchart LR
    subgraph UI["Extension UI Contexts"]
        Popup["Popup UI (popup.html / main.ts)"]
        Options["Options Page (options.html / main.ts)"]
    end

    subgraph SW["Background Service Worker"]
        BG["service-worker.ts"]
        StorageMgr["Storage & Migration Manager"]
        Scheduler["Schedule Alarm Manager"]
        IconMgr["Icon & Badge Manager"]
        MenuCmd["Context Menu & Commands"]
    end

    subgraph Storage["Browser Storage"]
        Sync[("chrome.storage.sync\n(settings + site rules)")]
        Local[("chrome.storage.local\n(fast origin cache + fallback)")]
    end

    subgraph Page["Web Page Context (All Permitted Frames)"]
        Early["content/early.ts (document_start)"]
        Detect["content/detector.ts"]
        Color["shared/color/*"]
        Transform["content/transformer.ts"]
        StyleGen["content/style-generator.ts"]
        Observer["content/observer.ts"]
        ShadowIframe["content/shadow-iframe.ts"]
        Adapters["adapters/registry.ts"]
    end

    Popup <-->|"Typed Messages"| BG
    Options <-->|"Typed Messages"| BG
    BG <--> StorageMgr
    StorageMgr <--> Sync
    StorageMgr <--> Local
    BG --> Scheduler
    BG --> IconMgr
    BG --> MenuCmd
    BG <-->|"Tab Broadcasts & Queries"| Early
    Local -.->|"Fast Cached Origin Decision"| Early
    Early --> Detect
    Detect --> Transform
    Color --> Transform
    Adapters --> Transform
    Transform --> StyleGen
    Transform --> Observer
    Transform --> ShadowIframe
```

---

## 3. Core Runtime Flows

### 3.1 Zero-White-Flash Execution Flow (`document_start`)

```mermaid
flowchart TD
    A["Navigation starts (document_start, pre-first-paint)"] --> B["Inject critical minimal CSS\nwith cached/default theme base background"]
    B --> C{"Read origin cache +\nglobal mode from storage.local"}
    C -->|"Disabled / Never Dark / Mode Off / Outside Schedule"| D["Immediately remove provisional CSS\n& stay dormant"]
    C -->|"Cached: Dark (Auto mode)"| D
    C -->|"Cached: Light or Always Dark"| E["Keep dark canvas;\napply base theme vars immediately"]
    C -->|"Cached: Mixed"| E
    C -->|"Unknown Origin (first visit)"| F["Keep provisional dark canvas\n(prevents white flash)"]
    E --> G["DOMContentLoaded / early body available"]
    F --> G
    G --> H["Run Smart Detection Engine\n(multi-signal weighted luminance)"]
    H --> I{"Detection Result"}
    I -->|"Dark (in Auto mode)"| J["Remove provisional CSS before paint;\nupdate origin cache = dark; go dormant"]
    I -->|"Light"| K["Apply full layered transformation;\nupdate origin cache = light"]
    I -->|"Mixed"| L["Apply region-scoped transformation;\nupdate origin cache = mixed"]
    I -->|"Low Confidence"| M["Apply conservative bg/text transform;\nreport low-confidence state"]
    K --> N["Start budgeted MutationObserver\n+ Shadow DOM / iframe theming"]
    L --> N
    M --> N
    N --> O["Report real state to Background\n(updates icon/badge & popup)"]
```

### 3.2 Live Toggle / Theme / Mode / Comfort Update Flow

1. User acts via **Popup**, **Options**, **`Alt+Shift+D`**, or **Context Menu**.
2. Background service worker (or Popup via Background) validates the request, persists updated settings or per-site rule to `storage.sync` (with `storage.local` cache sync & quota fallback).
3. Background updates toolbar icon/badge state for affected tab(s).
4. Background broadcasts a typed message (`SP_NOCTRA_APPLY_STATE`) to open tabs (or active tab for per-site toggles).
5. Content script updates CSS variables / regenerates rules **without page reload**, or cleanly removes all injected stylesheets, attributes, data markers, observers, and inline style overrides to restore the **exact original DOM**.

### 3.3 Re-Detection & Anti-Loop Flow

- Site-owned mutations (e.g., `html`/`body` `class`, `data-theme`, `data-bs-theme`, `style` changes, SPA `history.pushState`/`replaceState`/`popstate`, `bfcache` `pageshow`, system `prefers-color-scheme` change) trigger a **debounced** re-evaluation (`>= 120ms` debounce).
- Every node, `<style>`, `<link>`, or attribute written by SP Noctra carries an internal marker (`data-sp-noctra` or WeakMap registry). The `MutationObserver` ignores all extension-owned mutations, preventing infinite flicker loops.
- Work is queued and processed inside a per-frame time budget (`requestAnimationFrame` / idle slices) so heavy SPAs and infinite feeds never drop frames.

---

## 4. Folder & File Structure

```text
SP-Noctra/
├── manifest.json                    # MV3 manifest (source of truth for name, version, permissions, commands)
├── package.json                     # Scripts: dev, build, test, test:e2e, lint, typecheck, icons, zip
├── tsconfig.json                    # Strict TypeScript compiler config
├── vite.config.ts                   # Multi-entry build config (service worker, content, popup, options)
├── eslint.config.js                 # ESLint flat config
├── PRD.md                           # Product Requirements Document
├── Architecture.md                  # This architecture blueprint
├── Rules.md                         # Engineering guardrails & AI boundaries
├── Phases.md                        # Implementation roadmap
├── Design.md                        # Brand, colors, themes, typography, UI tokens
├── Memory.md                        # Live build & progress tracker
├── README.md                        # Final project docs (created during docs phase)
├── PRIVACY.md                       # Plain-language privacy policy draft
├── QA_CHECKLIST.md                  # Manual QA checklist (Features 1–10 + site archetypes)
├── STORE_LISTING.md                 # Honest Chrome Web Store listing copy & screenshot plan
├── _locales/
│   └── en/
│       └── messages.json            # All UI strings externalized for chrome.i18n
├── assets/
│   └── icons/
│       ├── source/                  # Clean original SVG vector sources (default + states)
│       │   ├── noctra-active.svg
│       │   ├── noctra-inactive.svg
│       │   └── noctra-disabled.svg
│       └── generated/               # Rasterized PNGs: 16, 32, 48, 128 × state variants
├── scripts/
│   ├── generate-icons.mjs           # Exports SVG sources to all PNG sizes & variants
│   └── package-zip.mjs              # Packages dist/ into store-ready SP-Noctra-v1.0.0.zip
├── src/
│   ├── shared/
│   │   ├── brand.ts                 # Central brand constants ("SP Noctra", tagline, version)
│   │   ├── types.ts                 # Core domain types (Mode, SiteRule, DetectionResult, etc.)
│   │   ├── schema.ts                # Versioned settings schema, defaults, validation & migrations
│   │   ├── themes.ts                # Declarative palette registry (Midnight, Graphite, Warm, AMOLED)
│   │   ├── messages.ts              # Typed message contracts & runtime validators
│   │   ├── schedule.ts              # Pure schedule window logic (incl. midnight wrap-around)
│   │   ├── storage.ts               # sync/local abstraction with fast cache & quota fallback
│   │   ├── url.ts                   # Origin extraction, restricted URL checks, payment/CAPTCHA heuristics
│   │   ├── i18n.ts                  # Thin typed wrapper around chrome.i18n.getMessage
│   │   └── color/
│   │       ├── parse.ts             # Parsers: hex, rgb/a, hsl/a, named, oklch, lab, lch, color-mix
│   │       ├── convert.ts           # sRGB / Linear / HSL / OKLCH conversions
│   │       ├── contrast.ts          # WCAG relative luminance, contrast ratio, contrast solver
│   │       ├── transform.ts         # Layered lightness remapping, hue preservation, saturation cap, comfort shift
│   │       └── gradient.ts          # Gradient stop parser/transformer & shadow transformer
│   ├── adapters/
│   │   ├── types.ts                 # SiteAdapter interface
│   │   ├── registry.ts              # Small curated adapter matcher
│   │   └── sites/                   # Minimal exception adapters (only genuinely hard cases)
│   ├── background/
│   │   ├── service-worker.ts        # Lifecycle entry point, message router, tab listeners
│   │   ├── scheduler.ts             # chrome.alarms management for Schedule mode boundaries
│   │   ├── icon-manager.ts          # Toolbar icon variant & subtle badge updates
│   │   └── menus-commands.ts        # Context menu & Alt+Shift+D command wiring
│   ├── content/
│   │   ├── early.ts                 # Tiny document_start bootstrap + provisional CSS + cache read
│   │   ├── engine.ts                # Orchestrator: lifecycle, state transitions, full teardown/restore
│   │   ├── detector.ts              # Weighted multi-signal light/dark/mixed detection engine
│   │   ├── css-vars.ts              # Site CSS custom property detection & smart override generator
│   │   ├── style-generator.ts       # Generates layered theme CSS, forms, scrollbars, print reset, focus
│   │   ├── media-guard.ts           # Image/video/canvas protection, bg-image scrim, dark-logo rescue, QR plate
│   │   ├── region-classifier.ts     # Per-section classification for Mixed pages
│   │   ├── shadow-iframe.ts         # Open Shadow DOM, adoptedStyleSheets, same-origin iframe traversal
│   │   ├── observer.ts              # Budgeted, debounced MutationObserver & SPA navigation hooks
│   │   └── sanitize.ts              # Strict sanitization for page-derived selectors/values
│   ├── popup/
│   │   ├── popup.html               # 360px popup shell
│   │   ├── popup.css                # Token-driven Midnight/active-theme styles
│   │   └── popup.ts                 # Controls, live sliders, state chips, instant messaging
│   └── options/
│       ├── options.html             # Full-tab settings shell
│       ├── options.css              # Token-driven spacious layout
│       └── options.ts               # Mode/schedule, defaults, searchable site rules, JSON I/O, About
└── tests/
    ├── unit/
    │   ├── color-parse.test.ts
    │   ├── color-contrast.test.ts
    │   ├── color-transform.test.ts
    │   ├── themes.test.ts
    │   ├── detector.test.ts
    │   ├── schema-migration.test.ts
    │   └── schedule.test.ts
    ├── e2e/
    │   ├── fixtures.spec.ts         # Playwright assertions across all fixture pages
    │   └── helpers.ts               # Extension loader, white-flash detector, contrast auditor
    └── fixtures/
        ├── light.html
        ├── dark.html
        ├── mixed.html
        ├── rich-ui.html             # Images, logos, SVG charts, QR, tables, forms, modals, dropdowns
        ├── spa-dynamic.html         # Route changes, infinite scroll, dynamic modals/toasts
        ├── shadow-dom.html          # Open shadow roots + adoptedStyleSheets
        ├── iframe-host.html         # Same-origin iframe + simulated frame test
        ├── css-vars.html            # Heavy custom property design system
        └── gradients-overlays.html  # Linear/radial gradients, scrims, frosted sticky header
```

---

## 5. Manifest V3 Permissions & Justification

Only the minimum permissions required for core functionality are declared:

| Permission / Field | Purpose | Justification |
| :--- | :--- | :--- |
| `storage` | Persist settings, per-site rules, and fast origin cache. | Required for Feature 1 (zero-flash cache) and Feature 8 (per-site memory & sync). |
| `alarms` | Trigger exact schedule start/end boundaries when popup is closed. | Required for Feature 10 (Schedule mode across midnight). |
| `contextMenus` | Provide `"Toggle SP Noctra on this site"`. | Required for Feature 9 (minimal context menu toggle). |
| `activeTab` | Safely interact with the current tab on user action. | Supports immediate popup/command state sync. |
| `host_permissions: ["<all_urls>"]` | Run `document_start` content script and apply live toggles/themes across any website user visits. | Strictly required for universal automatic zero-white-flash theming on every site. |
| `commands` (`_execute` / `toggle-site`) | Default `Alt+Shift+D` global toggle shortcut. | Required for Feature 9 (keyboard toggle). |

*Explicitly NOT requested:* `tabs` (not needed unless strictly required for URL outside activeTab — we check via content script / `sender.tab`), `geolocation`, `cookies`, `history`, `bookmarks`, `webRequest`, `declarativeNetRequest`, or external host permissions. Zero remote scripts or network calls.

---

## 6. Storage Schema & Sync Strategy

### Schema Versioning (`SCHEMA_VERSION = 1`)
- Stored in `chrome.storage.sync` under `spNoctraSettings`:
  - `schemaVersion`: integer
  - `globalMode`: `'auto' | 'always' | 'system' | 'schedule' | 'off'`
  - `schedule`: `{ start: '19:00', end: '07:00' }`
  - `themeId`: `'midnight' | 'graphite' | 'warm-dark' | 'amoled'`
  - `comfort`: `{ brightness: number, contrast: number, warmth: number, dimMedia: number }`
  - `siteRules`: compact map keyed by normalized origin (`{ mode?, themeId?, comfort?, updatedAt }`)
- Stored in `chrome.storage.local`:
  - `spNoctraCache`: fast flat map of origin → `{ detected: 'light' | 'dark' | 'mixed', confidence: number, updatedAt: number }` (LRU-bounded, e.g., max 1,000 origins).
  - `spNoctraSettingsFallback`: full settings mirror used seamlessly if `chrome.storage.sync` is unavailable or hits quota (`QUOTA_BYTES_PER_ITEM` / `QUOTA_BYTES`).
- **Migration runner (`src/shared/schema.ts`):** Pure sequential migrations `v0 -> v1 -> ...` executed on read/install/update so user settings are never wiped on upgrade.
- **Sync quota protection:** Before writing to `chrome.storage.sync`, measure UTF-8 byte size. Store global settings + most-recent rules in `sync`; overflow rules automatically stay safe in `local` and surface an honest status note in Options if local-only fallback is active.

---

## 7. CSS Specificity & Injection Strategy

To reliably win over aggressive site stylesheets **without** spraying `!important` everywhere or breaking `position: fixed`:

1. **Zero `filter` on `html`/`body`:** Comfort controls modify CSS custom properties (`--spn-*`) and transformed color values, never page-level CSS filters.
2. **Base Layer CSS (`<style data-sp-noctra="base">`):** Uses `:where()` for low-risk baseline defaults where possible, and explicit attribute scoping (`html[data-sp-noctra-active="true"]`) to elevate specificity cleanly (`0,1,1`+) without inline `!important`.
3. **CSS Custom Property First:** When a page defines design tokens (e.g., `--bg`, `--surface`, `--text`, `--color-background`), override those tokens inside a dedicated `<style data-sp-noctra="vars">` block. This gives the cleanest native-looking result.
4. **Element Override Layer (`<style data-sp-noctra="rules">`):** Scoped semantic overrides targeting computed light surfaces, borders, text, forms, tables, modals, and code blocks. Uses minimal targeted `!important` *only* to defeat inline `style="background: #fff"` or third-party `!important` declarations where unavoidable.
5. **Constructable Stylesheets (`adoptedStyleSheets`):** When a document or open shadow root relies heavily on `adoptedStyleSheets`, adopt a scoped SP Noctra stylesheet so updates take effect cleanly and remove instantly on disable.
6. **Print Safety:** Every visual rule is wrapped inside `@media not print { ... }` (plus explicit print reset rules where needed) so printing always produces clean light ink-saving pages.
7. **Forced Colors Respect:** Guard theme overrides against `@media (forced-colors: active)` so OS high-contrast accessibility modes always win.

---

## 8. Performance & Memory Architecture

| Target | Strategy |
| :--- | :--- |
| **Tiny `document_start` script** | `early.ts` contains only cache lookup, mode check, and critical base background CSS injection (~few KB target). Full transformation module loads smoothly without blocking paint. |
| **No long tasks during transform** | Batch DOM scans via `requestAnimationFrame` / chunked queues (`~6–8ms` work budget per frame). Skip hidden/zero-area/non-visual tags (`script`, `style`, `meta`, `link`, `head`). |
| **Fast color caching** | Memoize parsed and transformed CSS color strings in a bounded `Map` per session so repeated colors (`rgb(255,255,255)`) cost O(1). |
| **Zero idle cost on dark sites** | Once classified `dark` in `Auto` mode, disconnect active transform observers and leave only a lightweight theme-attribute listener on `html`/`body`. |
| **Leak-free teardown** | Every observer, event listener, stylesheet, attribute, and `WeakMap` reference is registered with a single `teardown()` controller invoked on toggle-off, disable, or page unload. |

---

## 9. Security & Error-Handling Architecture

- **No network requests, no remote code, no `eval`/`new Function`.**
- **Strict MV3 CSP:** `script-src 'self'; object-src 'self';`
- **Sanitization (`src/content/sanitize.ts`):** Never interpolate raw page text, class names, or URLs into HTML or CSS strings. Use `CSS.escape()` for dynamic identifiers and strict allowlist regexes for color values/URLs. Prefer `textContent` and `createElement` over `innerHTML`.
- **Restricted page safety:** Content scripts check URL schemes and wrap `chrome.runtime.sendMessage` / iframe access in defensive guards so `chrome://`, Web Store, PDF viewers, or cross-origin SecurityErrors fail silently and cleanly.
- **Payment & CAPTCHA iframe safety:** Heuristically skip injecting into known payment/auth/CAPTCHA iframes (e.g., Stripe, PayPal, reCAPTCHA, hCaptcha, Turnstile) so checkout flows and security widgets never break.
