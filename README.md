<div align="center">

<img src="assets/icons/source/noctra-active.svg" alt="SP Noctra icon" width="88" height="88" />

# SP Noctra

**Every website, beautifully dark.**

*Premium dark mode for the websites that forgot to build one.*

![Version](https://img.shields.io/badge/version-1.0.0-6EA8FE?style=flat-square&labelColor=0B0F14)
![License](https://img.shields.io/badge/license-MIT-4ADE80?style=flat-square&labelColor=0B0F14)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-4ADE80?style=flat-square&labelColor=0B0F14)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-6EA8FE?style=flat-square&labelColor=0B0F14)
![Runtime Dependencies](https://img.shields.io/badge/runtime_deps-0-4ADE80?style=flat-square&labelColor=0B0F14)
![Privacy](https://img.shields.io/badge/privacy-100%25_local-E6EDF3?style=flat-square&labelColor=0B0F14)
![Browsers](https://img.shields.io/badge/browsers-Chrome_%7C_Edge_%7C_Brave-8AB4FF?style=flat-square&labelColor=0B0F14)

[Features](#features) · [Themes](#themes) · [Installation](#installation) · [How It Works](#how-it-works) · [Architecture](#architecture) · [Development](#development) · [Contributing](#contributing)

</div>

---

## Overview

Many essential websites still ship only a bright white theme — no dark mode, no toggle, nothing. **SP Noctra** is an open-source **Manifest V3** browser extension (Chrome, Edge, and Brave) that automatically transforms light-only websites into a layered, readable dark theme from the very first frame — while leaving websites that already have a dark mode completely untouched.

There is **no `filter: invert(1)`**, **no whole-page CSS filter**, **no tracking**, **no external network requests**, and **zero runtime dependencies**.

### Why SP Noctra Is Different

| Capability | Typical Invert Extensions | **SP Noctra** |
| :--- | :--- | :--- |
| **Core method** | `filter: invert(1) hue-rotate(180deg)` | Semantic layered OKLCH color transformation + CSS variable overrides |
| **First paint** | White flash before dark applies | `document_start` critical CSS (`early.js`, **3.9 KB**) + origin cache |
| **Already-dark sites** | Often double-darkened or washed out | Detected automatically and left completely untouched |
| **Mixed pages** | Converts dark headers into light boxes | Per-section classification converts only light regions |
| **Photos, videos & charts** | Inverted or color-shifted | True colors preserved; optional `0–30%` media dim with hover restore |
| **Logos & QR codes** | Dark logos vanish; QR codes break | Monochrome dark SVGs rescued; multi-color logos untouched; white QR plate |
| **`position: fixed` / sticky** | Broken by root CSS filters | Zero filters on `html`/`body` — fixed layouts stay intact |
| **Toggle off** | Often leaves remnants or needs reload | Full snapshot/restore teardown without page reload |
| **Contrast** | Low-contrast text & neon links | Built-in WCAG AA solver (`>= 4.5:1` normal, `>= 3:1` large/UI) |
| **Privacy** | Often broad permissions or telemetry | 100% local & offline; zero analytics, ads, or network calls |

---

## Features

- **Zero White Flash** — Injects a minimal critical stylesheet at `document_start` before first paint, backed by a fast LRU-bounded `chrome.storage.local` origin cache (up to 1,000 origins) for instant repeat visits.
- **Smart Light / Dark / Mixed Detection** — Weighted multi-signal detection engine combining visible area-weighted background luminance, `html`/`body` fills, text luminance, CSS/meta `color-scheme`, dark/light class & attribute hints, `meta[name="theme-color"]`, and `prefers-color-scheme: dark` responsiveness.
- **Layered Depth, Not Flat Black** — Maps canvas, cards, modals, and borders onto distinct semantic layers (`Base` → `Surface` → `Elevated` → `Border`), preserving the original design hierarchy and brand hues.
- **Media, Logo, Chart & QR Protection** — Leaves `<img>`, `<video>`, `<picture>`, `<canvas>`, charts, and multi-color brand logos true to their original colors. Rescues monochrome dark inline SVG logos, protects background-image containers with a subtle text scrim only when needed, and places QR codes/barcodes on a crisp white plate.
- **Readable UI Guarantee** — Themes headings, body/muted text, links (`default`/`hover`/`visited`/`active`), buttons, forms, native dropdowns (`color-scheme: dark`), autofill, validation states, tables, code blocks, modals, scrollbars, selection highlights, and visible focus rings.
- **4 Built-In Themes** — Switch between `Midnight`, `Graphite`, `Warm Dark`, and `AMOLED Black` live across all open tabs without reloading.
- **Eye Comfort Controls** — Live `Brightness` (`70–120%`), `Contrast` (`75–125%`), `Warmth` (`0–100%`), and `Dim media` (`0–30%`, default `10%`) sliders applied through theme color math rather than whole-page CSS filters.
- **Per-Site Memory & Backup** — Persistent per-origin overrides (`Auto` / `Always Dark` / `Never Dark`, plus optional theme & comfort overrides), searchable rules manager in Options, JSON export/import, and confirmed reset.
- **One-Click Toggle, Context Menu & Shortcut** — Toolbar switch, right-click `"Toggle SP Noctra on this site"`, and `Alt+Shift+D` (rebindable via `chrome://extensions/shortcuts`) toggle cleanly with instant exact restoration.
- **Modes & Overnight Schedule** — `Auto`, `Always Dark`, `System` (OS `prefers-color-scheme`), `Schedule` (supports windows crossing midnight like `19:00–07:00` via `chrome.alarms`), and `Off`.
- **Dynamic Content & Web Components** — Persistent, deduplicated, frame-budgeted `MutationObserver` (handles dynamic sibling nodes and class switches), SPA navigation hooks (`pushState`/`replaceState`/`popstate`/`hashchange`), open Shadow DOM (`adoptedStyleSheets` with `<style>` fallback), and same-origin iframes (skipping payment/CAPTCHA frames).
- **Accessibility & Print Safety** — Restores light ink-saving appearance under `@media print`, opts out under `forced-colors: active`, honors `prefers-reduced-motion`, supports keyboard navigation with visible focus rings, and externalizes UI strings via `chrome.i18n`.

---

## Themes

Every theme uses semantic elevation layers verified by unit tests (`tests/unit/themes.test.ts`) to pass **WCAG AA (`>= 4.5:1`)** for `text`, `secondary`, `muted`, and `accent` against `base`, `surface`, and `elevated`.

| Theme | Base | Surface | Elevated | Border | Text | Secondary | Muted | Accent |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Midnight** *(default)* | `#0B0F14` | `#111820` | `#17212B` | `#263241` | `#E6EDF3` | `#B7C3CF` | `#9AA9B8` | `#6EA8FE` |
| **Graphite** | `#101012` | `#17181B` | `#1F2126` | `#2E3138` | `#ECEEF1` | `#C4C8CF` | `#A6ABB5` | `#8AB4FF` |
| **Warm Dark** | `#14100D` | `#1D1813` | `#282019` | `#3A2E24` | `#F2E8DC` | `#D8C8B2` | `#B8A894` | `#E0A458` |
| **AMOLED Black** | `#000000` | `#0A0A0A` | `#121212` | `#262626` | `#F5F5F5` | `#D4D4D4` | `#A3A3A3` | `#7DD3FC` |

Both the Popup (`360px`) and Options page dynamically mirror whichever theme and comfort settings are active.

---

## Installation

### Option 1 — Load Unpacked (Chrome, Edge, Brave)

1. Clone this repository and build the extension:
   ```bash
   git clone https://github.com/shantopaul/SP-Noctra.git
   cd SP-Noctra
   npm install
   npm run build
   ```
2. Open your browser's extension page:
   - Chrome: `chrome://extensions`
   - Brave: `brave://extensions`
   - Edge: `edge://extensions`
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the generated `dist/` folder.
5. Pin **SP Noctra** to your toolbar.

> **Tip:** To update after pulling new changes or editing code, run `npm run build` and click the reload button on the SP Noctra card.

### Option 2 — Build a Store-Ready ZIP

```bash
npm run build
npm run zip
```

Outputs `SP-Noctra-v1.0.0.zip` (~**81.0 KB**, 25 files) from `dist/` using a built-in zero-dependency Node ZIP packager.

---

## How It Works

### 1. Zero-White-Flash Pipeline

1. At `document_start`, `content/early.js` (**4,015 bytes**) synchronously injects `<style data-sp-noctra="early">` painting the dark canvas and `color-scheme: dark` before first paint.
2. It reads `chrome.storage.local` immediately to switch to the active theme's exact base color, or removes the provisional layer immediately if SP Noctra is disabled, outside schedule, or cached as `dark` in `Auto` mode.
3. When the DOM is ready, `content/engine.js` synchronously disables `earlyStyle` (`earlyStyle.disabled = true`) inside the same tick to run detection against the site's **true original computed colors** without yielding a paint frame — avoiding both white flashes and dark-site misdetection.

### 2. Multi-Signal Detection Thresholds

SP Noctra evaluates weighted signals using WCAG 2.1 relative luminance (`0` = black, `1` = white):

| Constant | Value | Meaning |
| :--- | :---: | :--- |
| `DARK_LUM_THRESHOLD` | `0.22` | Surfaces at or below are classified dark |
| `LIGHT_LUM_THRESHOLD` | `0.50` | Surfaces at or above are classified light |
| `MIXED_MINOR_RATIO` | `0.14` | Both light and dark regions covering `>= 14%` of visible area triggers `mixed` |
| `LOW_CONFIDENCE_THRESHOLD` | `0.58` | Confidence below this triggers conservative background/text styling |

### 3. Reversible Transformation & Performance

- Overrides site `:root` CSS custom properties first (`css-vars.ts`) before generating scoped fallback CSS (`style-generator.ts`).
- Processes explicit computed light surfaces, gradients, borders, text, and shadows through a **persistent deduplicated `requestAnimationFrame` queue** (`~8ms`/frame budget) so simultaneous dynamic sibling cards are never dropped.
- Snapshots every touched element's original `style` attribute so toggling off restores the exact original DOM without reloading.
- Uses a tiny curated adapter registry (`src/adapters/`) only for hard cases (`wikipedia`, `google-docs-sheets`, `maps`); the generic engine handles the rest of the web.

---

## Architecture

```mermaid
flowchart LR
    subgraph UI["Extension UI"]
        Popup["Popup (360px)"]
        Options["Options Page"]
    end

    subgraph SW["Background Service Worker"]
        Router["Message Router"]
        Alarms["Schedule Alarms"]
        Icons["Icon State Manager"]
        Menus["Context Menu & Alt+Shift+D"]
    end

    subgraph Store["Local Browser Storage"]
        Sync[("chrome.storage.sync")]
        Local[("chrome.storage.local\n(origin cache + fallback)")]
    end

    subgraph Page["Web Page Context (All Permitted Frames)"]
        Early["early.js (document_start)"]
        Engine["engine.js\n(detect · color · transform · observer · shadow/iframe)"]
    end

    Popup <-->|"Typed Messages"| Router
    Options <-->|"Typed Messages"| Router
    Router <--> Sync
    Router <--> Local
    Router --> Alarms
    Router --> Icons
    Router --> Menus
    Local -.->|"Fast Cache"| Early
    Early --> Engine
    Router <-->|"Live State Broadcast"| Engine
```

### Repository Structure

```text
SP-Noctra/
├── manifest.json                 # MV3 manifest (permissions, commands, content scripts, CSP)
├── _locales/en/messages.json     # Externalized chrome.i18n English strings
├── assets/icons/
│   ├── source/                   # Original layered-eclipse SVG sources (active, inactive, disabled)
│   └── generated/                # Rasterized PNGs: 16, 32, 48, 128 × 3 variants
├── scripts/
│   ├── build.mjs                 # Builds UI/SW ES modules + self-contained IIFE content scripts
│   ├── generate-icons.mjs        # Deterministic SVG -> PNG export via @resvg/resvg-js
│   └── package-zip.mjs           # Zero-dependency cross-platform ZIP packager
├── src/
│   ├── background/               # service-worker, scheduler, icon-manager, menus-commands
│   ├── content/                  # early, engine, detector, region-classifier, css-vars,
│   │                             # style-generator, media-guard, observer, shadow-iframe, sanitize
│   ├── shared/                   # brand, types, schema, themes, theme-vars, schedule, url,
│   │   └── color/                # messages, storage, i18n, and OKLCH/WCAG color engine
│   ├── adapters/                 # Minimal curated edge-case registry (wikipedia, docs, maps)
│   ├── popup/                    # 360px active-theme-mirrored popup UI
│   └── options/                  # Full-tab settings, schedule, searchable rules & JSON I/O
└── tests/
    ├── unit/                     # 11 Vitest suites (65 tests)
    ├── e2e/                      # Playwright Chromium extension suite (9 tests)
    └── fixtures/                 # 9 local HTML fixture pages (+ iframe child)
```

---

## Measured Metrics (`v1.0.0`)

| Metric | Measured Value |
| :--- | :--- |
| Runtime dependencies | **0** |
| `dist/content/early.js` | **4,015 bytes (3.9 KB)** |
| `dist/content/engine.js` | **62,073 bytes (60.6 KB)** *(self-contained IIFE)* |
| `SP-Noctra-v1.0.0.zip` | **82,912 bytes (81.0 KB)** *(25 files)* |
| Production build time | **~0.5 s** |
| Unit tests (`vitest run`) | **11 files, 65 / 65 passing** |
| E2E tests (`playwright test`) | **9 / 9 Chromium tests passing** |
| Idle DOM observer on already-dark sites | **Stopped** *(only lightweight attribute toggle listener active)* |

---

## Permissions Justification

SP Noctra requests only the minimum Manifest V3 permissions required for core behavior:

| Permission | Purpose |
| :--- | :--- |
| `storage` | Store settings and site rules (`storage.sync` with `storage.local` fallback) and the zero-flash origin cache. |
| `alarms` | Trigger exact `Schedule` mode transitions (including overnight midnight wrap-around). |
| `contextMenus` | Provide the single `"Toggle SP Noctra on this site"` menu item. |
| `activeTab` | Sync state and toolbar icon updates safely on user action. |
| `<all_urls>` | Inject `document_start` CSS and automatically theme websites the user visits. |

Not requested: `geolocation`, `history`, `cookies`, `bookmarks`, `webRequest`, or external host APIs.

---

## Privacy & Security

- **100% local & offline:** No telemetry, analytics, ads, remote code, or external network requests.
- **Strict MV3 CSP:** `script-src 'self'; object-src 'self';` — no `eval()` or `new Function()`.
- **Safe DOM/CSS handling:** Strict escaping and allowlist sanitization (`src/content/sanitize.ts`); `textContent` and `createElement` used throughout UI surfaces instead of dynamic `innerHTML`.
- **Typed message validation:** Every runtime message passes explicit type guards (`src/shared/messages.ts`).
- Full policy: [PRIVACY.md](PRIVACY.md).

---

## Honest Limitations

- **Browser-restricted pages:** `chrome://`, `edge://`, `brave://`, Chrome Web Store, and built-in PDF viewer internals cannot be scripted by Manifest V3 extensions.
- **Closed Shadow DOM:** Closed shadow roots cannot be inspected or styled externally.
- **Payment & CAPTCHA iframes:** Frames from providers such as Stripe, PayPal, Adyen, reCAPTCHA, hCaptcha, and Cloudflare Turnstile are intentionally left untouched to protect checkouts and security widgets.
- **Canvas editors & web maps:** Canvas-rendered editing grids and map tile panes are preserved untouched so content and geographic colors stay accurate.
- **No geolocation sunrise/sunset:** Deliberately omitted to avoid location permission and network requests.

---

## Development

### Prerequisites

- **Node.js** `>= 20.0.0`
- **npm** `>= 10`

### Commands

```bash
npm install           # Install dev dependencies (0 runtime deps)
npm run dev           # Watch mode rebuilding dist/ on changes
npm run icons         # Regenerate PNG icons from SVG sources
npm run typecheck     # Strict TypeScript check (tsc --noEmit)
npm run lint          # ESLint v9 flat config check
npm run format        # Format codebase with Prettier
npm run format:check  # Verify Prettier formatting
npm test              # Run unit tests (Vitest)
npm run build         # Production MV3 build -> dist/
npm run test:e2e      # Run Playwright Chromium E2E tests
npm run zip           # Package dist/ -> SP-Noctra-v1.0.0.zip
```

> **Note:** On first E2E run on a fresh machine, run `npx playwright install chromium` if no cached Playwright Chromium binary exists.

### Dev Dependencies

All packages are **dev-only** (never bundled into the extension): `typescript`, `vite`, `vitest`, `@playwright/test`, `eslint`, `@eslint/js`, `typescript-eslint`, `globals`, `prettier`, `@resvg/resvg-js`, `@types/chrome`, `@types/node`.

---

## Contributing

Contributions, bug reports, and real-site edge cases are very welcome.

1. Fork the repository and create a focused branch (e.g., `fix/table-border-contrast`).
2. Keep changes minimal, strictly typed, and aligned with [Rules.md](Rules.md) and [Architecture.md](Architecture.md).
3. **Never** add `filter: invert(1)` hacks, whole-page CSS filters, runtime dependencies without justification, or network/tracking code.
4. Make small, clear conventional commits (e.g., `fix(engine): ...`, `feat(adapters): ...`).
5. Ensure every gate passes before opening a PR:
   ```bash
   npm run typecheck && npm run lint && npm run format:check && npm test && npm run build && npm run test:e2e
   ```

Found a site that looks wrong (white card, faint text, missing logo, flash)? Open an issue with the **URL**, **browser version**, **selected theme**, and a **screenshot** so we can reproduce and add a clean generic fix (or a minimal adapter if truly needed).

---

## Project Documentation

| Document | Contents |
| :--- | :--- |
| [PRD.md](PRD.md) | Product requirements, target users, feature specs & Definition of Done |
| [Architecture.md](Architecture.md) | Runtime flows, module structure, storage strategy & CSS specificity |
| [Design.md](Design.md) | Exact theme palettes, typography, spacing, icon direction & UI specs |
| [Rules.md](Rules.md) | Engineering standards, security/error rules & contributor boundaries |
| [Phases.md](Phases.md) | 10-phase implementation roadmap |
| [Memory.md](Memory.md) | Build progress tracker, measured metrics & decisions log |
| [PRIVACY.md](PRIVACY.md) | Plain-language local-only privacy policy |
| [QA_CHECKLIST.md](QA_CHECKLIST.md) | Manual QA verification checklist & site archetype matrix |
| [STORE_LISTING.md](STORE_LISTING.md) | Chrome Web Store copy draft & screenshot capture plan |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Contributor setup, engineering rules, commit style & PR checklist |
| [LICENSE](LICENSE) | MIT open-source license |

---

## License

Licensed under the [MIT License](LICENSE) © 2026 Shanto Paul.

<div align="center">

**SP Noctra** — *Every website, beautifully dark.*

</div>
