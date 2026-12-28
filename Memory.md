# Memory — SP Noctra Project Tracker

> **Update Rule:** Update this file immediately after completing a file, module, verification pass, or phase. Always keep **Current Focus**, **Active File**, and **Completed** accurate so any session can resume cleanly without losing context.

**Product:** SP Noctra — Premium Dark Mode for Every Website  
**Version Target:** `1.0.0`  
**Active Branch:** `feature/1.0.0`  
**Last Updated:** 2026-12-28  
**Current Phase:** Phase 3 Complete — Ready for Phase 4  
**Active File:** None *(next: Phase 4 — `early.ts`, `css-vars.ts`, `style-generator.ts`, `media-guard.ts`, `engine.ts`)*  

---

## 1. Current Snapshot

| Field | Status |
| :--- | :--- |
| **Phase** | Phase 3 / 10 Complete |
| **Currently Working On** | Phase 3 verification complete & pushed on `feature/1.0.0` |
| **Next Immediate Task** | Phase 4: Zero-white-flash injector, CSS variable overrides, layered style generator, media guard & engine orchestrator |
| **Build Status** | PASS (`node scripts/build.mjs` → `dist/`, 279ms) |
| **Typecheck** | PASS (`tsc --noEmit`, 0 errors) |
| **Lint** | PASS (`eslint .`, 0 errors, 0 warnings) |
| **Format Check** | PASS (`prettier --check .`) |
| **Unit Tests** | PASS (`vitest run`: 8 files, 51 / 51 tests passed) |
| **ZIP Package** | PASS (Phase 1 verified `SP-Noctra-v1.0.0.zip`) |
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

---

## 3. Phase Progress Checklist

- [x] **Phase 1:** Project scaffold, manifest, build pipeline & icons
- [x] **Phase 2:** Shared types, schema migrations, themes, color engine & unit tests
- [x] **Phase 3:** Smart light/dark/mixed detection engine & region classifier
- [ ] **Phase 4:** Zero-white-flash injector, layered transform engine & media guard
- [ ] **Phase 5:** Dynamic content (`MutationObserver`), open Shadow DOM, iframes & `adoptedStyleSheets`
- [ ] **Phase 6:** Popup UI (`360px`)
- [ ] **Phase 7:** Options page, searchable site rules manager, JSON export/import & reset
- [ ] **Phase 8:** Background orchestration (modes, schedule alarms, shortcut, icon states, context menu)
- [ ] **Phase 9:** Curated minimal site adapters & visual/performance polish
- [ ] **Phase 10:** Playwright E2E fixture tests, `README.md`, `PRIVACY.md`, `QA_CHECKLIST.md`, `STORE_LISTING.md` & `.zip` package

---

## 4. Key Decisions Log

| Date | Decision | Reason |
| :--- | :--- | :--- |
| 2026-12-28 | Standard clean filenames (`PRD.md`, `Architecture.md`, `Rules.md`, `Phases.md`, `Design.md`, `Memory.md`) | Avoid stray spaces for clean tooling, linking, and git hygiene. |
| 2026-12-28 | Zero runtime dependencies in MV3 extension bundle | Keeps `document_start` script fast, tiny, auditable, and strictly offline. |
| 2026-12-28 | `scripts/build.mjs` builds content scripts as separate classic IIFEs | Prevents MV3 ES-module content script import failures. |
| 2026-12-28 | OKLab/OKLCH for contrast solver and color transformation | Perceptually uniform lightness remapping preserves brand hue far better than naive HSL. |
| 2026-12-28 | Check `grad` suffix before `rad` in `parseAngle` | Caught by unit test: `200grad` ends with `rad`. |
| 2026-12-28 | Zero-length schedule window (`start === end`) treated as inactive | Avoids accidental always-on behavior while users pick times. |
| 2026-12-28 | Conservative sync limits (`90KB` total, `7.5KB` item) | Prevents Chrome sync quota errors with graceful overflow fallback to `storage.local`. |

---

## 5. Known Limitations & Notes

- Browser-restricted pages (`chrome://`, Chrome Web Store, PDF viewer internals) cannot be scripted by MV3 extensions.
- Closed Shadow DOM roots cannot be inspected or styled externally.
- Payment/CAPTCHA iframes are intentionally skipped (`isSensitiveIframeUrl`).
- Rollup emits an expected `Generated an empty chunk` notice for Phase 1 `early.ts` / `engine.ts` no-op scaffolds until Phases 3–4 land.

---

## 6. Session Log

- **2026-12-28:** Completed Phase 1 & Phase 2 on `feature/1.0.0` and pushed. Completed Phase 3 (`sanitize.ts`, `detector.ts`, `region-classifier.ts`, `detector.test.ts`); 51/51 unit tests, typecheck, lint, format:check, and build passing.
