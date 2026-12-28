# Memory — SP Noctra Project Tracker

> **Update Rule:** Update this file immediately after completing a file, module, verification pass, or phase. Always keep **Current Focus**, **Active File**, and **Completed** accurate so any session can resume cleanly without losing context.

**Product:** SP Noctra — Premium Dark Mode for Every Website  
**Version Target:** `1.0.0`  
**Last Updated:** 2026-12-28  
**Current Phase:** Pre-Implementation Complete — Ready for Phase 1  
**Active File:** None *(awaiting coding start — next: Phase 1 scaffold)*  

---

## 1. Current Snapshot

| Field | Status |
| :--- | :--- |
| **Phase** | Planning & Documentation Complete (0 / 10 coding phases started) |
| **Currently Working On** | Pre-coding documentation suite complete |
| **Next Immediate Task** | Phase 1: Initialize git/project scaffold (`package.json`, `tsconfig.json`, `vite.config.ts`, `manifest.json`, icons) |
| **Build Status** | Not yet scaffolded |
| **Typecheck / Lint** | Not yet scaffolded |
| **Unit / E2E Tests** | Not yet scaffolded |
| **Blockers** | None |

---

## 2. Completed Work

### Pre-Coding Documentation
- [x] `SP Noctra — Gemini Prompt.md` *(source specification provided)*
- [x] `PRD.md` — Full product requirements, exact brand identity, target users, Features 1–10 + dynamic content, NFRs, out-of-scope, deliverables & Definition of Done.
- [x] `Architecture.md` — MV3 architecture diagrams, zero-white-flash flow, folder/file structure, tech stack, permissions justification, storage/sync schema, CSS specificity strategy, performance & security design.
- [x] `Rules.md` — Brand/copy rules, do/don't matrix, zero-runtime-dependency policy, error-handling rules, sensitive iframe boundaries, git workflow & AI boundaries.
- [x] `Phases.md` — 10 sequential implementation phases with exact files and exit gates.
- [x] `Design.md` — 4 exact theme palettes (`Midnight`, `Graphite`, `Warm Dark`, `AMOLED Black`), semantic tokens, typography scale, spacing/radius tokens, icon system, popup/options blueprints, motion rules.
- [x] `Memory.md` — Live progress tracker initialized.

---

## 3. Phase Progress Checklist

- [ ] **Phase 1:** Project scaffold, manifest, build pipeline & icons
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
| 2026-12-28 | Skip geolocation-based sunrise/sunset scheduling | Avoids requesting location permission or making network requests (aligns with privacy rules). |
| 2026-12-28 | Native system font stack in Popup & Options UI | Zero webfont network calls, instant rendering, native OS polish. |
| 2026-12-28 | Exact brand spelling `SP Noctra` everywhere | Final locked identity per spec Section 0. |

---

## 5. Known Limitations & Notes (To Track During Build)

*(Will be populated with real measured findings as phases complete.)*
- Browser-restricted pages (`chrome://`, Chrome Web Store, PDF viewer internals) cannot be scripted by MV3 extensions.
- Closed Shadow DOM roots cannot be inspected or styled externally.
- Payment/CAPTCHA iframes are intentionally left untouched to prevent breaking security or checkout flows.

---

## 6. Session Log

- **2026-12-28:** Read `SP Noctra — Gemini Prompt.md` and generated all 6 pre-implementation docs (`PRD.md`, `Architecture.md`, `Rules.md`, `Phases.md`, `Design.md`, `Memory.md`). Ready to start Phase 1 coding when instructed.
