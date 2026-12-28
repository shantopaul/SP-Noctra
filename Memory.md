# Memory — SP Noctra Project Tracker

> **Update Rule:** Update this file immediately after completing a file, module, verification pass, or phase. Always keep **Current Focus**, **Active File**, and **Completed** accurate so any session can resume cleanly without losing context.

**Product:** SP Noctra — Premium Dark Mode for Every Website  
**Version Target:** `1.0.0`  
**Active Branch:** `feature/1.0.0`  
**Last Updated:** 2026-12-28  
**Current Phase:** All 10 Phases Complete — `v1.0.0` Release Candidate Verified  
**Active File:** None *(all phases complete on `feature/1.0.0`, ready for PR / merge to `main`)*  

---

## 1. Current Snapshot

| Field | Status |
| :--- | :--- |
| **Phase** | **10 / 10 Complete** |
| **Currently Working On** | Phase 10 verified & pushed on `feature/1.0.0` |
| **Next Immediate Task** | Manual real-site QA (`QA_CHECKLIST.md`), capture store screenshots (`STORE_LISTING.md`), merge PR to `main` |
| **Build Status** | PASS (`node scripts/build.mjs` → `dist/`, 580ms; `early.js` 3.9 KB, `engine.js` 60.6 KB) |
| **Typecheck** | PASS (`tsc --noEmit`, 0 errors) |
| **Lint** | PASS (`eslint .`, 0 errors, 0 warnings) |
| **Format Check** | PASS (`prettier --check .`) |
| **Unit Tests** | PASS (`vitest run`: 11 files, 65 / 65 tests passed) |
| **E2E Tests** | PASS (`playwright test`: 9 / 9 Chromium fixture tests passed in 11.5s) |
| **ZIP Package** | PASS (`SP-Noctra-v1.0.0.zip`, 25 files, 81.0 KB) |
| **Blockers** | None |

---

## 2. Completed Work

### Pre-Coding Documentation (`main`)
- [x] `SP Noctra — Gemini Prompt.md` *(source specification)*
- [x] `PRD.md`, `Architecture.md`, `Rules.md`, `Phases.md`, `Design.md`, `Memory.md`, `.gitignore`

### Phase 1 — Project Scaffold, Manifest & Build Pipeline (`feature/1.0.0`)
- [x] Configs: `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, `vitest.config.ts`.
- [x] Build & packaging: `vite.config.ts`, `scripts/build.mjs`, `scripts/package-zip.mjs`.
- [x] Manifest & i18n: `manifest.json`, `_locales/en/messages.json`.
- [x] Icons: `assets/icons/source/*.svg`, `scripts/generate-icons.mjs`, `assets/icons/generated/*.png` (12 PNGs).
- [x] Minimal compiling MV3 scaffolds: `early.ts`, `engine.ts`, `service-worker.ts`, `popup.{html,ts}`, `options.{html,ts}`.

### Phase 2 — Shared Foundation, Color Engine & Unit Tests (`feature/1.0.0`)
- [x] `src/shared/brand.ts` — single source of truth for brand identity constants.
- [x] `src/shared/types.ts` — domain types for modes, rules, themes, detection, messaging, and colors.
- [x] `src/shared/themes.ts` — declarative palette registry (`Midnight`, `Graphite`, `Warm Dark`, `AMOLED Black`).
- [x] `src/shared/schema.ts` — versioned schema (`v1`), comfort clamping, `v0 → v1` migration, JSON import/export validation.
- [x] `src/shared/i18n.ts` — safe `chrome.i18n.getMessage` wrapper with fallback for Node/test environments.
- [x] `src/shared/schedule.ts` — 24h time validation, same-day & midnight-crossing schedule evaluation, next boundary calculator.
- [x] `src/shared/url.ts` — origin normalizer, restricted URL checks, sensitive payment/CAPTCHA iframe matcher.
- [x] `src/shared/messages.ts` — typed message protocol & runtime type guards.
- [x] `src/shared/storage.ts` — `sync`/`local` abstraction, UTF-8 byte estimator, LRU cache pruning (max 1,000 origins), quota-safe fallback writes & status reporting.
- [x] `src/shared/color/convert.ts` — sRGB ↔ linear ↔ HSL ↔ OKLab/OKLCH ↔ CIE Lab (D50→D65), alpha compositing, mixing.
- [x] `src/shared/color/parse.ts` — hex (3/4/6/8), rgb/a, hsl/a (deg/grad/rad/turn), 148 CSS named colors, oklab, oklch, lab, lch, `color-mix()` (nested-safe). *(Bug fixed during unit test run: check `grad` before `rad` in `parseAngle`.)*
- [x] `src/shared/color/contrast.ts` — WCAG 2.1 relative luminance, contrast ratio (with alpha compositing), hue-preserving OKLCH contrast solver.
- [x] `src/shared/color/transform.ts` — layered dark-mode remapping, chroma capping, comfort adjustments (`brightness`, `contrast`, `warmth`) in color math, bounded FIFO memoization cache.
- [x] `src/shared/color/gradient.ts` — gradient stop transformer & dark-appropriate shadow transformer.
- [x] `tests/unit/` — 7 test files (`color-parse`, `color-contrast`, `color-transform`, `themes`, `schema-migration`, `schedule`, `url-messages`), 40/40 tests passing including WCAG AA checks for all 4 built-in themes.

### Phase 3 — Smart Light / Dark / Mixed Detection Engine (`feature/1.0.0`)
- [x] `src/content/sanitize.ts` — `escapeCssIdent`, `isSafeCustomPropertyName`, `sanitizeCssValue`, `sanitizeCssColorValue`, `isSafeMarkerValue` (rejects breakout/script/import payloads).
- [x] `src/content/detector.ts` — pure `classifyFromSignals()` + live DOM `detectDocumentTheme()` combining area-weighted region luminance, `html`/`body` background, text luminance, CSS/meta `color-scheme`, dark/light class & `data-theme` hints, `meta[name="theme-color"]`, and `prefers-color-scheme: dark` stylesheet responsiveness (cross-origin safe).
- [x] `src/content/region-classifier.ts` — pure `classifyRegionLuminance()` + `markMixedRegions()` / `clearRegionMarkers()` tagging only light regions on `mixed` pages while leaving already-dark regions untouched.
- [x] `tests/unit/detector.test.ts` — 11 tests covering pure light, pure dark, mixed (dark header & dark canvas + light cards), low-confidence fallback, region luminance compositing, and sanitizer injection defense.

### Phase 4 — Zero-White-Flash Injector & Transformation Engine (`feature/1.0.0`)
- [x] `src/content/early.ts` — ultra-tiny `document_start` bootstrap (`early.js` **4,015 bytes**) painting dark base before first paint, checking `storage.local` settings/cache to immediately lift on disabled or cached-dark sites.
- [x] `src/content/css-vars.ts` — semantic CSS custom property discovery & safe override generator (cross-origin safe, skips `--spn-*` and unresolved `var()` references).
- [x] `src/content/style-generator.ts` — layered CSS generator for `full`, `mixed`, and `conservative` modes with zero `invert()` / zero `html`/`body` filters, `@media not print`, `forced-colors` opt-out, links/forms/autofill/tables/code/modals/scrollbars/focus/selection, individual media dimming with hover restore, logo/QR/bg-scrim rules.
- [x] `src/content/media-guard.ts` — non-destructive protection for `<img>`/`<video>`/`<picture>`/`<canvas>`, background-image scrim heuristic, strict monochrome dark SVG logo rescue (preserving multi-color logos & charts), explicit dark logo chip, and white QR/barcode plates.
- [x] `src/content/engine.ts` — full reversible lifecycle orchestrator (`engine.js` **49,569 bytes**) with `requestAnimationFrame`-budgeted transforms, exact inline style snapshot/restore `teardown()`, `bfcache` (`pageshow`), system-theme live listener, typed messaging, and origin cache updates.
- [x] `tests/unit/style-generator.test.ts` — 6 tests verifying CSS safety, media-dim toggle, mixed/conservative scoping, semantic variable role inference, and sanitizer rejection.

### Phase 5 — Dynamic Content, Shadow DOM, Iframes & Constructable Stylesheets (`feature/1.0.0`)
- [x] `src/content/observer.ts` — `NoctraObserver` with batched `requestAnimationFrame` subtree handling, `runMuted()` anti-loop guard, stylesheet-swap & large-DOM debounced re-evaluation, lightweight theme-toggle watcher (dormant-safe on dark sites), and reversible SPA history (`pushState`/`replaceState`/`popstate`/`hashchange`) hooks.
- [x] `src/content/shadow-iframe.ts` — `ShadowIframeManager` theming open Shadow DOM roots (preferring `adoptedStyleSheets` with `<style>` fallback), document constructable stylesheet sync, and same-origin iframes while skipping sensitive payment/CAPTCHA frames.
- [x] `src/content/engine.ts` — integrated dynamic observer, muted writes, `ShadowIframeManager`, `pagehide` leak-free teardown, and `bfcache` restore handling (`engine.js` **58,743 bytes**).
- [x] `tests/unit/shadow-observer.test.ts` — 5 tests covering observer anti-loop guards, theme-toggle attribute matching, shadow/iframe CSS safety, and sensitive iframe filtering.

### Phase 6 — Popup UI (`360px`) (`feature/1.0.0`)
- [x] `src/shared/theme-vars.ts` — shared active-theme CSS variable applier for Popup & Options UI (mirrors comfort adjustments live).
- [x] `_locales/en/messages.json` — added localized English strings for all Popup controls & detection chips.
- [x] `src/popup/popup.html`, `popup.css`, `popup.ts` — minimal, calm, accessible `360px` popup with inline layered-eclipse mark, hostname + live detected chip (`Light` / `Already Dark` / `Mixed` / `Low Confidence` / `Restricted`), prominent per-site toggle switch, 5-mode segmented control, 4-theme layered swatch picker, live Brightness/Contrast/Warmth/Dim-media sliders + Reset, footer `All settings` link & `Alt+Shift+D` shortcut hint, reduced-motion & focus-visible support.

### Phase 7 — Options Page & Per-Site Rules Manager (`feature/1.0.0`)
- [x] `src/options/options.html`, `options.css`, `options.ts` — full-tab active-theme-mirrored settings experience with global mode segmented control, schedule time pickers (with midnight-wrap summary), 4-theme swatch picker, live eye-comfort sliders + Reset, searchable per-site rules manager (add rule form, cached detection badge, inline mode/theme overrides, delete, confirmed clear-all), sync/local storage status pill, JSON export/import with validation banners, themed `<dialog>` confirmation modal, confirmed reset-all, About/privacy summary, shortcut link, and honest browser limitations list.

### Phase 8 — Background Orchestration (`feature/1.0.0`)
- [x] `src/background/icon-manager.ts` — dynamic per-tab PNG icon state (`active` / `inactive` / `disabled`) + honest tooltip updates & `deriveIconState()`.
- [x] `src/background/scheduler.ts` — exact `chrome.alarms` boundary scheduler supporting overnight midnight-spanning windows.
- [x] `src/background/menus-commands.ts` — minimal `"Toggle SP Noctra on this site"` context menu (idempotent registration) and `Alt+Shift+D` (`toggle-site`) keyboard command wiring.
- [x] `src/background/service-worker.ts` — MV3 lifecycle migrations (`onInstalled`, `onStartup`), `storage.onChanged` alarm sync, `tabs.onActivated`/`onUpdated` icon sync, validated typed message router, and live cross-tab state broadcasts.

### Phase 9 — Curated Site Adapters & Visual Polish (`feature/1.0.0`)
- [x] `src/adapters/types.ts`, `src/adapters/registry.ts`, and 3 curated adapters (`wikipedia.ts`, `google-docs-sheets.ts`, `maps.ts`) keeping exceptions strictly minimal while protecting math images, canvas editors, and map tile panes.
- [x] `src/content/engine.ts` — wired `findMatchingAdapter()` supporting `preferredMode`, `protectedSelectors`, and reversible `<style data-sp-noctra="adapter">` injection (`engine.js` **61,260 bytes**).
- [x] `src/content/style-generator.ts` — added `<mark>` highlight readability and chart SVG `<text>` label adaptation (data fills preserved).
- [x] `tests/unit/adapters.test.ts` — 3 tests verifying minimal registry matching, non-match fallback to generic engine, and zero `invert()` in adapter CSS.

### Phase 10 — E2E Fixture Tests, Docs & Store Packaging (`feature/1.0.0`)
- [x] `src/content/engine.ts` — critical real-browser bug fix caught by Playwright E2E: synchronously set `earlyStyle.disabled = true` while running `detectDocumentTheme()` so `early.ts`'s dark background does not skew detection (zero repaint/zero white flash).
- [x] `tests/fixtures/` — 9 fixture pages (+ `iframe-child.html`): `light`, `dark`, `mixed`, `rich-ui`, `spa-dynamic`, `shadow-dom`, `iframe-host`, `css-vars`, `gradients-overlays`.
- [x] `playwright.config.ts`, `tests/e2e/helpers.ts`, `tests/e2e/fixtures.spec.ts` — real Chromium extension E2E suite (7/7 passing), including cached-Chromium fallback helper.
- [x] `README.md`, `PRIVACY.md`, `QA_CHECKLIST.md`, `STORE_LISTING.md` — full honest docs, permissions justification, measured bundle sizes, manual QA matrix, and screenshot capture plan.
- [x] Packaged `SP-Noctra-v1.0.0.zip` (25 files, **80.8 KB**).

---

## 3. Phase Progress Checklist

- [x] **Phase 1:** Project scaffold, manifest, build pipeline & icons
- [x] **Phase 2:** Shared types, schema migrations, themes, color engine & unit tests
- [x] **Phase 3:** Smart light/dark/mixed detection engine & region classifier
- [x] **Phase 4:** Zero-white-flash injector, layered transform engine & media guard
- [x] **Phase 5:** Dynamic content (`MutationObserver`), open Shadow DOM, iframes & `adoptedStyleSheets`
- [x] **Phase 6:** Popup UI (`360px`)
- [x] **Phase 7:** Options page, searchable site rules manager, JSON export/import & reset
- [x] **Phase 8:** Background orchestration (modes, schedule alarms, shortcut, icon states, context menu)
- [x] **Phase 9:** Curated minimal site adapters & visual/performance polish
- [x] **Phase 10:** Playwright E2E fixture tests, `README.md`, `PRIVACY.md`, `QA_CHECKLIST.md`, `STORE_LISTING.md` & `.zip` package

---

## 4. Key Decisions Log

| Date | Decision | Reason |
| :--- | :--- | :--- |
| 2026-12-28 | Standard clean filenames (`PRD.md`, `Architecture.md`, `Rules.md`, `Phases.md`, `Design.md`, `Memory.md`) | Avoid stray spaces for clean tooling, linking, and git hygiene. |
| 2026-12-28 | Zero runtime dependencies in MV3 extension bundle | Keeps `document_start` script fast, tiny, auditable, and strictly offline. |
| 2026-12-28 | `scripts/build.mjs` builds content scripts as separate classic IIFEs | Prevents MV3 ES-module content script import failures. |
| 2026-12-28 | OKLab/OKLCH for contrast solver and color transformation | Perceptually uniform lightness remapping preserves brand hue far better than naive HSL. |
| 2026-12-28 | Synchronously toggle `earlyStyle.disabled = true` during detection | Caught by real Chromium E2E: prevents `early.ts` provisional dark fill from making light pages look already-dark while keeping zero white flash. |
| 2026-12-28 | Check `grad` suffix before `rad` in `parseAngle` | Caught by unit test: `200grad` ends with `rad`. |
| 2026-12-28 | Zero-length schedule window (`start === end`) treated as inactive | Avoids accidental always-on behavior while users pick times. |
| 2026-12-28 | Conservative sync limits (`90KB` total, `7.5KB` item) | Prevents Chrome sync quota errors with graceful overflow fallback to `storage.local`. |

---

## 5. Known Limitations & Notes

- Browser-restricted pages (`chrome://`, Chrome Web Store, PDF viewer internals) cannot be scripted by MV3 extensions.
- Closed Shadow DOM roots cannot be inspected or styled externally.
- Payment/CAPTCHA iframes are intentionally skipped (`isSensitiveIframeUrl`).
- `early.js` payload measured at **4,015 bytes (3.9 KB)**; `engine.js` self-contained bundle measured at **62,073 bytes (60.6 KB)** (zero Rollup warnings).

---

## 6. Session Log

- **2026-12-28:** Added MIT `LICENSE`, `CONTRIBUTING.md`, and updated `README.md` license/contributing links on `feature/1.0.0`.
- **2026-12-28:** Real-site QA fix from user screenshots on `otp.haiproxy.top`: replaced cancelling rAF queue with persistent deduplicated `transformQueue` in `engine.ts`, added `!important` inline priority for computed light overrides (fully restored on teardown), observed dynamic `class` mutations in `observer.ts`, tightened popup vertical spacing to eliminate scrollbar, and added 2 E2E regression tests. All 65 unit + 9 E2E tests passing.
