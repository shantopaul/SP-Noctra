# Memory — SP Noctra Project Tracker

> **Update Rule:** Update this file immediately after completing a file, module, verification pass, or phase. Always keep **Current Focus**, **Active File**, and **Completed** accurate so any session can resume cleanly without losing context.

**Product:** SP Noctra — Premium Dark Mode for Every Website  
**Version Target:** `1.0.0`  
**Active Branch:** `feature/1.0.0`  
**Last Updated:** 2026-12-28  
**Current Phase:** Phase 1 Complete — Ready for Phase 2  
**Active File:** None *(next: Phase 2 — `src/shared/*` core types, themes, schema & color engine)*  

---

## 1. Current Snapshot

| Field | Status |
| :--- | :--- |
| **Phase** | Phase 1 / 10 Complete |
| **Currently Working On** | Phase 1 verification complete & committed on `feature/1.0.0` |
| **Next Immediate Task** | Phase 2: Shared types, versioned schema migrations, 4 themes, color engine & unit tests |
| **Build Status** | PASS (`node scripts/build.mjs` → `dist/`, 298ms) |
| **Typecheck** | PASS (`tsc --noEmit`, 0 errors) |
| **Lint** | PASS (`eslint .`, 0 errors, 0 warnings) |
| **Format Check** | PASS (`prettier --check .`) |
| **Unit Tests** | Configured (Vitest, 0 test files yet — arriving in Phase 2) |
| **ZIP Package** | PASS (`SP-Noctra-v1.0.0.zip`, 22 entries, 35.8 KB) |
| **Blockers** | None |

---

## 2. Completed Work

### Pre-Coding Documentation (`main`)
- [x] `SP Noctra — Gemini Prompt.md` *(source specification)*
- [x] `PRD.md`, `Architecture.md`, `Rules.md`, `Phases.md`, `Design.md`, `Memory.md`, `.gitignore`

### Phase 1 — Project Scaffold, Manifest & Build Pipeline (`feature/1.0.0`)
- [x] Branch `feature/1.0.0` created from `main`.
- [x] `package.json`, `package-lock.json` — zero runtime dependencies; dev-only tooling (`vite`, `typescript`, `vitest`, `eslint`, `typescript-eslint`, `prettier`, `@resvg/resvg-js`, `@types/chrome`, `@types/node`).
- [x] `tsconfig.json` — strict mode, `noUncheckedIndexedAccess`, `noImplicitReturns`, `isolatedModules`.
- [x] `eslint.config.js` — ESLint v9 flat config with strict TS rules (`no-explicit-any`, `consistent-type-imports`, `no-console`).
- [x] `.prettierrc`, `.prettierignore` — consistent formatting rules (`*.md` excluded from churn).
- [x] `vitest.config.ts` — Node unit test runner configured for `tests/unit/**/*.test.ts`.
- [x] `vite.config.ts` + `scripts/build.mjs` — MV3 multi-entry build (ES module UI/service worker + self-contained classic IIFE content scripts `early.js` and `engine.js` + static assets & watch mode).
- [x] `scripts/package-zip.mjs` — zero-dependency cross-platform ZIP packager using Node `node:zlib` (`deflateRawSync`) + IEEE CRC-32.
- [x] `manifest.json` — MV3, exact `__MSG_extName__` (`SP Noctra`), minimal permissions (`storage`, `alarms`, `contextMenus`, `activeTab`, `<all_urls>`), `Alt+Shift+D` command, strict CSP.
- [x] `_locales/en/messages.json` — externalized English brand & UI strings.
- [x] `assets/icons/source/` — original geometric layered-eclipse SVGs (`active`, `inactive`, `disabled`).
- [x] `scripts/generate-icons.mjs` + `assets/icons/generated/` — 12 PNGs exported (`16`, `32`, `48`, `128` × 3 variants) and visually verified.
- [x] Minimal compiling Phase 1 entry scaffolds: `src/content/early.ts`, `src/content/engine.ts`, `src/background/service-worker.ts`, `src/popup/popup.{html,ts}`, `src/options/options.{html,ts}`.

---

## 3. Phase Progress Checklist

- [x] **Phase 1:** Project scaffold, manifest, build pipeline & icons
- [ ] **Phase 2:** Shared types, schema migrations, themes, color engine & unit tests
- [ ] **Phase 3:** Smart light/dark/mixed detection engine & region classifier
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
| 2026-12-28 | Standard clean filenames (`PRD.md`, `Architecture.md`, `Rules.md`, `Phases.md`, `Design.md`, `Memory.md`) | Avoid stray spaces in markdown filenames for clean tooling, linking, and git hygiene. |
| 2026-12-28 | Zero runtime dependencies in MV3 extension bundle | Keeps `document_start` script fast, tiny, auditable, and strictly offline. |
| 2026-12-28 | `scripts/build.mjs` builds content scripts as separate classic IIFEs | Prevents MV3 ES-module content script import failures and keeps `early.js` self-contained and tiny. |
| 2026-12-28 | `@resvg/resvg-js` as dev-only dependency for icon rasterization | Deterministic, crisp SVG→PNG exports directly from source SVGs without native OS tools. |
| 2026-12-28 | Pure-Node ZIP packager (`scripts/package-zip.mjs`) | Cross-platform store packaging without adding an `archiver` dependency. |
| 2026-12-28 | Defer `@playwright/test` + browser download to Phase 10 | Keeps Phase 1 lightweight while preserving the `test:e2e` script slot. |
| 2026-12-28 | Skip geolocation-based sunrise/sunset scheduling | Avoids requesting location permission or making network requests. |
| 2026-12-28 | Native system font stack in Popup & Options UI | Zero webfont network calls, instant rendering, native OS polish. |
| 2026-12-28 | Exact brand spelling `SP Noctra` everywhere | Final locked identity per spec Section 0. |

---

## 5. Known Limitations & Notes

- Browser-restricted pages (`chrome://`, Chrome Web Store, PDF viewer internals) cannot be scripted by MV3 extensions.
- Closed Shadow DOM roots cannot be inspected or styled externally.
- Payment/CAPTCHA iframes are intentionally left untouched to prevent breaking security or checkout flows.
- `npm install` reported 3 dev-only audit advisories (ESLint 9 deprecation warning / transitive packages); runtime extension bundle has **0** dependencies.
- Rollup emits an expected `Generated an empty chunk` notice for the Phase 1 `early.ts` / `engine.ts` no-op scaffolds until Phase 3–4 implementations land.

---

## 6. Session Log

- **2026-12-28:** Initialized GitHub repo on `main` (`571b8f7`). Created `feature/1.0.0`, completed full Phase 1 scaffold, manifest, locales, icons, build & zip scripts, and verified `icons`, `typecheck`, `lint`, `format:check`, `test`, `build`, and `zip`. Ready for Phase 2.
