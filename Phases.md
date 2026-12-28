# Phases — SP Noctra Implementation Roadmap

**Product:** SP Noctra — Premium Dark Mode for Every Website  
**Version:** 1.0.0  
**Rule:** After every phase, run `typecheck`, `lint`, `test`, and `build` (plus E2E from Phase 10 onward), commit cleanly in small logical commits, and update `Memory.md`. Never leave the repo broken between phases.

---

## Overview

```mermaid
flowchart LR
    P1["Phase 1\nScaffold & Build"] --> P2["Phase 2\nShared & Color Engine"]
    P2 --> P3["Phase 3\nDetection Engine"]
    P3 --> P4["Phase 4\nZero-Flash & Transform"]
    P4 --> P5["Phase 5\nDynamic / Shadow / Iframe"]
    P5 --> P6["Phase 6\nPopup UI"]
    P6 --> P7["Phase 7\nOptions & Rules"]
    P7 --> P8["Phase 8\nModes / Schedule / Shortcut"]
    P8 --> P9["Phase 9\nAdapters & Polish"]
    P9 --> P10["Phase 10\nTests, Docs & Package"]
```

---

## Phase 1 — Project Scaffold, Manifest & Build Pipeline
**Goal:** Establish a clean, strict TypeScript MV3 build pipeline producing a loadable `dist/` folder from day one.

**Tasks:**
- Initialize git repository (if not initialized) and `.gitignore`.
- Create `package.json` with scripts: `dev`, `build`, `typecheck`, `lint`, `test`, `test:e2e`, `icons`, `zip`.
- Configure `tsconfig.json` (strict mode, no implicit any, isolated modules).
- Configure `vite.config.ts` for MV3 multi-entry bundling (`early.ts`, `engine.ts`, `service-worker.ts`, `popup.html`, `options.html`, plus static assets & `_locales`).
- Configure `eslint.config.js` and Prettier defaults.
- Create `manifest.json` (MV3, exact name `SP Noctra`, minimal permissions, `Alt+Shift+D` command, `_locales/en/messages.json` placeholder entries).
- Create original SVG icon sources (`active`, `inactive`, `disabled`) and `scripts/generate-icons.mjs` to export `16`, `32`, `48`, and `128` PNG variants.
- Create `scripts/package-zip.mjs` producing store-ready `.zip` from `dist/`.

**Exit Gate:** `npm run icons`, `npm run typecheck`, `npm run lint`, and `npm run build` succeed cleanly; `dist/` loads unpacked in Chromium with no manifest errors.

---

## Phase 2 — Shared Types, Settings, Themes, Color Engine & Unit Tests
**Goal:** Build the pure, zero-DOM, zero-dependency core foundation with complete unit test coverage.

**Tasks:**
- `src/shared/brand.ts` — single source of truth for brand name, title, taglines, version.
- `src/shared/types.ts` — domain types (`GlobalMode`, `SiteMode`, `ThemeId`, `ComfortSettings`, `SiteRule`, `DetectionResult`, `CachedOriginState`).
- `src/shared/schema.ts` — versioned schema (`SCHEMA_VERSION = 1`), defaults, validators, and pure migration runner.
- `src/shared/themes.ts` — declarative theme registry (`Midnight`, `Graphite`, `Warm Dark`, `AMOLED Black`) with exact semantic tokens.
- `src/shared/schedule.ts` — pure schedule window evaluator (including midnight wrap-around, edge cases like equal start/end).
- `src/shared/url.ts` — origin normalizer, restricted scheme checks, sensitive payment/CAPTCHA iframe matcher.
- `src/shared/messages.ts` — typed message contracts and runtime validators.
- `src/shared/storage.ts` — `storage.sync` + `storage.local` fast cache, LRU pruning, quota fallback, and byte-size estimator.
- `src/shared/i18n.ts` — typed `chrome.i18n.getMessage` helper with fallback.
- `src/shared/color/`:
  - `parse.ts` (hex, rgb/rgba, hsl/hsla, named colors, oklch, lab, lch, `color-mix()`)
  - `convert.ts` (sRGB ↔ linear ↔ HSL ↔ OKLCH)
  - `contrast.ts` (WCAG relative luminance, contrast ratio, hue-preserving lightness solver)
  - `transform.ts` (layered surface/text/border/accent remapping, saturation capping, warmth/brightness/contrast shifts)
  - `gradient.ts` (gradient stop parsing/transforming & box/text-shadow transforming)
- Unit tests in `tests/unit/` covering all parsers, conversions, WCAG math, theme palette compliance, migration logic, and schedule windows.

**Exit Gate:** All unit tests pass with high coverage; zero DOM/`chrome.*` imports in pure math/schema modules; `typecheck`, `lint`, `build` green.

---

## Phase 3 — Smart Light / Dark / Mixed Detection Engine
**Goal:** Build the weighted multi-signal detection engine and per-section region classifier.

**Tasks:**
- `src/content/detector.ts`:
  - Area-weighted visible background luminance sampling across `html`, `body`, `header`, `main`, `nav`, `aside`, `footer`, hero sections, and largest viewport containers.
  - Native signal inspection: CSS `color-scheme`, `<meta name="color-scheme">`, `<meta name="theme-color">`, dark-mode class/attribute conventions (`dark`, `data-theme`, `data-bs-theme`, etc.), and `prefers-color-scheme` responsiveness.
  - Foreground-to-background text luminance check in main content areas.
  - Output: `{ classification: 'light' | 'dark' | 'mixed', confidence: number, signals, reasonText }`.
- `src/content/region-classifier.ts`:
  - Evaluate individual layout regions on `mixed` pages so already-dark regions stay untouched while light sections are tagged for transformation.
- `src/content/sanitize.ts`:
  - Strict escaping and allowlist checks for selectors, custom property names, and values derived from page content.
- `tests/unit/detector.test.ts` testing scoring weights, thresholds, mixed detection, and low-confidence fallback.

**Exit Gate:** Detection engine accurately distinguishes light, dark, mixed, and low-confidence pages; unit tests green; zero false positives on dark themes.

---

## Phase 4 — Zero-White-Flash Injector & Layered Transformation Engine
**Goal:** Eliminate white flashes from the very first frame and apply reversible, layered premium dark styling.

**Tasks:**
- `src/content/early.ts`:
  - Ultra-small `document_start` bootstrap injecting critical base background CSS before first paint.
  - Instant `chrome.storage.local` origin cache lookup & global mode check; immediately tear down provisional layer on cached-dark or disabled sites before content paints.
- `src/content/css-vars.ts`:
  - Detect and intelligently override site CSS custom properties (surfaces, text, borders, accents).
- `src/content/style-generator.ts`:
  - Generate layered semantic CSS (`Base`, `Surface`, `Elevated`, `Border`, `Text`, `Secondary`, `Muted`, `Accent`, `Success`, `Warning`, `Danger`, soft dark `Shadow`).
  - Complete UI guarantees: links (default/hover/visited/active), buttons, forms, native dropdown `color-scheme: dark`, autofill, tables, code blocks, modals/popups/toasts, slim scrollbars, selection colors, focus rings.
  - Wrap styles in `@media not print` and respect `@media (forced-colors: active)`.
  - Zero `filter` on `html`/`body`.
- `src/content/media-guard.ts`:
  - Protect `<img>`, `<video>`, `<picture>`, `<canvas>`.
  - Optional `Dim media` (0–30%, default 10%) with instant hover restore.
  - Detect background-image containers (skip solid fill; add readable scrim only if text needs contrast).
  - Rescue monochrome dark logos/icons (subtle light plate or safe monochrome SVG/icon-font recolor; never recolor multi-color brand logos).
  - Preserve SVG chart/map data colors (adapt backgrounds/gridlines/labels only).
  - Keep QR codes/barcodes on a white plate.
- `src/content/engine.ts`:
  - Coordinate early → detect → transform → live update (theme/comfort/mode) → complete instant `teardown()` restoring the exact original page without reload.
  - Handle `bfcache` (`pageshow`), reloads, and background tabs.

**Exit Gate:** Zero white flash verified on light sites; dark sites untouched in Auto mode; one-call `teardown()` restores exact original styles; no `position: fixed` breakage.

---

## Phase 5 — Dynamic Content, Shadow DOM, Iframes & Constructable Stylesheets
**Goal:** Ensure SPAs, infinite scroll, overlays, web components, and iframes never appear half-white or broken.

**Tasks:**
- `src/content/observer.ts`:
  - Batched, throttled, frame-budgeted `MutationObserver` (`requestAnimationFrame` chunks) ignoring all SP Noctra-owned nodes/attributes to prevent loops.
  - Detect site theme toggles (`html`/`body` class or attribute mutations), SPA navigations (`pushState`/`replaceState`/`popstate`), large DOM replacements, and system theme changes.
  - Clean disconnect when disabled or on dark sites in Auto mode (leaving only lightweight theme-toggle watcher).
- `src/content/shadow-iframe.ts`:
  - Traverse and theme open Shadow DOM roots cleanly; document closed shadow root limits.
  - Support `adoptedStyleSheets` / constructable stylesheets where feasible.
  - Theme same-origin iframes (and rely on content-script all_frames for permitted cross-origin frames), explicitly skipping payment/CAPTCHA/auth frames.

**Exit Gate:** Infinite scroll, dynamic modals, SPA route swaps, open Shadow DOM, and iframes theme immediately without jank or loops.

---

## Phase 6 — Popup UI (~360px)
**Goal:** Ship a calm, minimal, native-feeling popup built with active theme tokens and 100% real working controls.

**Tasks:**
- `src/popup/popup.html`, `popup.css`, `popup.ts`:
  - Brand header (`SP Noctra` + tagline), active hostname, live detected state chip (`Light` / `Already Dark` / `Mixed` / `Restricted`) with honest one-line explanation.
  - Large, clear per-site toggle button/switch.
  - 5-mode segmented control (`Auto`, `Always`, `System`, `Schedule`, `Off`).
  - 4-theme swatch picker (`Midnight`, `Graphite`, `Warm Dark`, `AMOLED Black`) showing base/surface/accent with selected indicator.
  - Eye comfort sliders: `Brightness`, `Contrast`, `Warmth` with live numeric readouts and `Reset`.
  - `Dim media` slider (`0–30%`, default `10%`).
  - Footer: `All settings` link (opens Options) + shortcut hint (`Alt+Shift+D`).
  - Dynamic theme mirroring: popup instantly reflects whichever theme is active.
  - Restricted-page empty state (honest message on `chrome://`, Web Store, etc.).
  - Full keyboard accessibility, visible focus rings, `prefers-reduced-motion`, `chrome.i18n` labels.

**Exit Gate:** Every popup control updates live, persists across reload, and matches active theme tokens with zero dead UI.

---

## Phase 7 — Options Page & Per-Site Rules Manager
**Goal:** Ship the full-tab settings, rules manager, backup/restore, and About experience.

**Tasks:**
- `src/options/options.html`, `options.css`, `options.ts`:
  - Global mode selector & schedule start/end time pickers (clear note on midnight wrap-around).
  - Default theme picker & default eye-comfort sliders with Reset.
  - Searchable per-site rules table/list: edit mode/theme override per origin, delete single rule, `Clear all site rules` with confirmation.
  - Storage status indicator (honest note if sync quota fallback to local is active).
  - JSON export & validated JSON import (clear error feedback for malformed files).
  - `Reset all settings` button with confirmation dialog.
  - About section: version, local-only privacy summary, keyboard shortcut rebinding instructions, honest browser limitations list.
  - Full keyboard navigation, ARIA labels, active theme mirroring, `chrome.i18n`.

**Exit Gate:** Search, edit, delete, clear-all, JSON round-trip export/import, and reset all work reliably with validation and accessible controls.

---

## Phase 8 — Background Orchestration: Modes, Schedule, Shortcut, Icon & Context Menu
**Goal:** Wire up seamless cross-tab live control and OS/browser integration in the service worker.

**Tasks:**
- `src/background/service-worker.ts`: message router, install/update migration hook, live `storage.onChanged` broadcast to open tabs, `onActivated`/`onUpdated` icon sync.
- `src/background/scheduler.ts`: `chrome.alarms` exact scheduling for next start/end boundary (including crossing midnight) and live tab refresh on transition.
- `src/background/icon-manager.ts`: update toolbar icon variant (`active` / `inactive` / `disabled`) and subtle tooltip/badge reflecting true per-tab state.
- `src/background/menus-commands.ts`: context menu `"Toggle SP Noctra on this site"` and `Alt+Shift+D` (`chrome.commands`) instant toggle without reload.

**Exit Gate:** Switching mode, theme, schedule boundary, context menu, or `Alt+Shift+D` updates open tabs and icon state live without reload.

---

## Phase 9 — Curated Site Adapters & Final Visual Polish
**Goal:** Handle notorious edge cases gracefully and refine visual/UX polish to shipping quality.

**Tasks:**
- `src/adapters/types.ts`, `registry.ts`, and minimal `src/adapters/sites/` for only truly hard cases (e.g., complex canvas/docs/code-host edge cases discovered during testing — kept minimal).
- Audit scrollbars, autofill, focus rings, selection color, button states, tables, code syntax blocks, tooltips, and reduced-motion transitions.
- Audit popup/options spacing, visual hierarchy, contrast, empty states, and error states.
- Confirm bundle size of `early.ts` and measure transformation timing on fixture pages.

**Exit Gate:** Polished look and behavior across all 4 themes with minimal, clean adapter code.

---

## Phase 10 — E2E Fixture Tests, QA Checklist, Documentation & Store Packaging
**Goal:** Verify every single acceptance criterion in real Chromium, document honestly, and ship the release package.

**Tasks:**
- Create all 9 fixture HTML pages in `tests/fixtures/` (`light`, `dark`, `mixed`, `rich-ui`, `spa-dynamic`, `shadow-dom`, `iframe-host`, `css-vars`, `gradients-overlays`).
- Implement Playwright E2E suite (`tests/e2e/fixtures.spec.ts` + `helpers.ts`) asserting:
  - Accurate detection result
  - Zero-white-flash critical CSS applied at load
  - WCAG contrast passing on transformed text/UI
  - Images untouched
  - Toggle off restores exact original styles
  - Dynamic content, open Shadow DOM, and iframes themed
- Write deliverables:
  - `README.md` (with measured performance notes, permissions justification, honest limitations, Chrome load steps)
  - `PRIVACY.md`
  - `QA_CHECKLIST.md` (Features 1–10 + dynamic content + 10 real-world site archetypes)
  - `STORE_LISTING.md` (exact brand identity, honest copy, screenshot capture plan)
- Run full verification suite: `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e`, `npm run build`, `npm run zip`.
- Update `Memory.md` with final verified status and compile final engineering report.

**Exit Gate:** All 14 Definition-of-Done items verified, all automated tests green, `dist/` and `.zip` ready to load and submit.
