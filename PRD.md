# PRD — SP Noctra

**Product:** SP Noctra — Premium Dark Mode for Every Website  
**Version:** 1.0.0  
**Platform:** Chromium Browser Extension (Manifest V3 — Chrome, Edge, Brave)  
**License Model:** Open Source, 100% Local & Offline  
**Document Status:** Baseline Pre-Implementation Specification  

---

## 1. Brand Identity (Final & Exact)

All user-facing text, manifest fields, store metadata, documentation, and icons must use these exact brand values without renaming or altering capitalization.

| Attribute | Exact Value |
| :--- | :--- |
| **Product Name** | `SP Noctra` *(space + capital `N`; never `SPNoctra`, `Sp Noctra`, or `Noctra SP`)* |
| **Compact Fallback** | `Noctra` *(only in ultra-compact UI where space cannot fit `SP Noctra`)* |
| **Pronunciation** | "SP NOK-tra" *(derived from "night")* |
| **Full Brand Title** | `SP Noctra — Premium Dark Mode for Every Website` |
| **Short Brand Title** | `SP Noctra` |
| **Primary Tagline** | `Every website, beautifully dark.` |
| **Secondary Tagline** | `Premium dark mode for the websites that forgot to build one.` |
| **Short Store Description** | `Automatically turns light-only websites into a premium dark mode. Zero white flash, smart detection, images untouched.` |
| **Default Theme** | Midnight (`#0B0F14` base, `#111820` surface, `#17212B` elevated, `#6EA8FE` accent) |
| **Brand Voice** | Calm, concise, technical, honest. Real engine state only — no hype, no invented user counts, ratings, or superlatives. |

### Full Store Description (Baseline Copy)

> Some websites still only have a light mode. No dark option, no toggle, nothing — just a bright white page at midnight. SP Noctra fixes that automatically.
>
> Open any light-only website and SP Noctra instantly converts it into a premium dark mode — before you even notice. No white flash. No flicker. No cheap color inversion. The page looks like its own designers built a beautiful dark theme for it: layered dark surfaces with real depth, soft borders, perfectly readable text, and the site's own brand colors preserved.
>
> And if a website already has a proper dark mode? SP Noctra detects it and leaves it completely untouched. It only works where it's needed.
>
> SP Noctra is for people who live in dark mode and are tired of the few bright websites that break the spell. Every website, beautifully dark.

*Honesty rule:* Before store submission, revise any line in the store listing that does not exactly match implemented behavior. Never invent metrics, reviews, or ratings.

---

## 2. Problem Statement & What to Build

### The Problem
Many essential websites — news outlets, documentation portals, e-commerce sites, legacy government/university portals, banking dashboards, and internal tools — still ship only a bright white theme. Existing dark-mode extensions frequently rely on crude `filter: invert(1)` hacks that:
- Flash blinding white on initial page load before applying.
- Double-darken websites that already have native dark modes.
- Invert or muddy photographs, videos, logos, charts, maps, and QR codes.
- Break `position: fixed` elements, stacking contexts, modals, and scroll performance.
- Produce flat pure-black pages with unreadable low-contrast text and lost brand identity.

### What to Build
Build a complete, production-ready **Manifest V3 browser extension** called **SP Noctra** that:
1. Automatically detects whether each opened page is **Light**, **Dark**, or **Mixed**.
2. Leaves already-dark websites **completely untouched** in Auto mode.
3. Transforms light websites (and only the light regions of mixed websites) into a **layered, design-grade dark theme** from the very first painted frame — with **zero white flash**.
4. Preserves true colors for photos, videos, charts, maps, QR codes, and colorful brand logos while rescuing monochrome dark logos/icons from becoming invisible.
5. Uses a real semantic color transformation engine with built-in WCAG contrast enforcement (no global CSS `invert()`).
6. Ships with 4 premium themes, live eye-comfort controls, per-site persistent memory, one-click/shortcut/context-menu toggling, global modes including schedule across midnight, dynamic content handling (SPA, Shadow DOM, iframes, constructable stylesheets), and clean instant reversal without page reload.

### Core Quality Pillars
- **Instant:** Zero white flash, no visible delay, no repaint flicker.
- **Premium:** Layered depth (base / surface / elevated / border), soft dark shadows, WCAG contrast, preserved brand hues.
- **Unbreakable:** No half-white/half-black regressions, no invisible text, no inverted photos, no broken forms/modals/dropdowns/fixed elements.

---

## 3. Targeted Users & Use Cases

| User Persona | Primary Pain Point | Core Need from SP Noctra |
| :--- | :--- | :--- |
| **Developers & Technical Readers** | Docs, RFCs, issue trackers, and API references stuck in bright white during late-night coding. | Zero-flash dark docs, preserved code syntax highlighting, readable tables, zero lag. |
| **Night-Time Browsers & Students** | Eye strain switching between dark OS/apps and glaring light news, research, or university portals. | Warm Dark / Midnight themes, live Brightness/Contrast/Warmth sliders, optional media dimming, scheduled night hours. |
| **OLED / AMOLED Display Users** | Wants crisp deep blacks without garish neon halos or broken UI depth. | True AMOLED Black theme (`#000000` base with `#0A0A0A` / `#121212` elevated layers) and soft borders. |
| **Privacy-Conscious Power Users** | Distrusts extensions requesting excessive permissions or sending browsing telemetry. | 100% local offline execution, minimal justified permissions, no tracking/analytics, JSON backup/restore. |
| **Design-Sensitive Professionals** | Rejects ugly inverted extensions that ruin brand aesthetics and logos. | Semantic layered theming, preserved brand colors, per-site instant override memory, native-feeling popup UI. |

---

## 4. Detailed Feature Requirements

### Feature 1 — Zero White Flash
- **FR-1.1:** Inject a minimal critical CSS payload at `document_start` (before first paint) in all permitted frames, painting the page background with the active theme's base color.
- **FR-1.2:** Maintain a fast `chrome.storage.local` per-origin cache storing detected state (`light` / `dark` / `mixed`) and user override (`auto` / `always` / `never`). On repeat visits, apply the exact cached decision immediately at `document_start`.
- **FR-1.3:** On first visits to unknown origins in `Auto` mode, apply a provisional dark background immediately, run detection as early as possible, and cleanly remove the provisional layer before content paints if the site turns out to be already dark — avoiding both white flashes and double-darkening.
- **FR-1.4:** Transition from provisional background to full themed page seamlessly with no flicker, layout shift, or repaint jump.
- **FR-1.5:** Handle page reloads, back/forward navigation (`bfcache` restore), SPA route changes, browser-startup tab restores, and background tabs.

### Feature 2 — Smart Light / Dark / Mixed Detection
- **FR-2.1:** Compute weighted multi-signal classification with an explicit confidence score:
  - Computed background colors of `html`, `body`, and largest visible layout regions (`header`, `main`, `aside`, `footer`, hero sections), weighted by visible area.
  - Native site signals: CSS `color-scheme`, `<meta name="color-scheme">`, `<meta name="theme-color">`, common dark-mode classes/attributes (`class="dark"`, `data-theme="dark"`, `data-bs-theme="dark"`, etc.), and responsiveness to `prefers-color-scheme`.
  - Foreground-to-background text color relationship in main content regions.
  - WCAG relative luminance calculation with explicit documented thresholds.
- **FR-2.2:** Outcome routing:
  - **Light:** Apply full premium dark transformation.
  - **Dark:** Leave completely untouched in `Auto` mode; report `"Already dark — left untouched"`.
  - **Mixed:** Evaluate regions/sections individually and convert only light sections; keep already-dark sections untouched.
  - **Low Confidence:** Apply conservative transformation (backgrounds and text only) and allow manual per-site override.
- **FR-2.3:** Debounced re-detection triggered by site theme toggles (`html`/`body` class or attribute mutations), SPA navigations, large DOM replacements, and system theme changes (in `System` mode). Extension mutations must never trigger re-detection loops.

### Feature 3 — Image, Video, Logo, Chart & QR Protection
- **FR-3.1:** Never invert or color-shift `<img>`, `<video>`, `<picture>`, or `<canvas>` elements.
- **FR-3.2:** Provide an optional **Dim media** slider (`0–30%`, default `10%`) that gently dims images/videos for night comfort and restores full brightness instantly on hover, without affecting layout, aspect ratio, or video controls.
- **FR-3.3:** Detect elements with background images (not flat colors) and avoid painting dark fills over them; add a subtle readable dark scrim/overlay only where foreground text needs contrast.
- **FR-3.4:** Detect likely monochrome dark logos/icons (small images, SVG fills, icon fonts) and either place them on a subtle light chip/plate or recolor only genuinely monochrome SVG/icon-font glyphs to the theme text color. Preserve multi-color brand logos exactly.
- **FR-3.5:** Preserve data colors in SVG charts, diagrams, and maps; adapt only backgrounds, gridlines, and labels for readability.
- **FR-3.6:** Keep QR codes and barcodes scannable on a white plate.

### Feature 4 — Readable Text & UI Guarantee
- **FR-4.1:** Establish clear contrast hierarchy across body text, headings, muted/secondary text, captions, and footnotes.
- **FR-4.2:** Keep links distinct in default, hover, visited, and active states while preserving original link hue adjusted for dark-background contrast.
- **FR-4.3:** Theme buttons preserving primary brand hues, giving secondary/ghost buttons dark surfaces and soft borders, and keeping disabled/hover/active/focus states unmistakable.
- **FR-4.4:** Theme all form controls (`input`, `textarea`, `select`, dropdowns, checkboxes, radios, switches, sliders, date pickers, placeholders, autofill states, validation states, focus rings) and prevent jarring native browser dropdown clashes (`color-scheme: dark`).
- **FR-4.5:** Theme tables (headers, zebra striping, hover rows, borders, sticky headers) and code blocks (dark surface + preserved readable syntax highlighting tokens).
- **FR-4.6:** Theme overlays (modals, popups, tooltips, toasts, menus, drawers, cookie banners, chat widgets) using elevated surface layers and dark-appropriate shadows so no bright white boxes remain.
- **FR-4.7:** Style slim dark scrollbars (page and inner containers where supported), themed text selection colors, and always-visible focus rings.
- **FR-4.8:** Enforce WCAG contrast inside the color engine itself: `>= 4.5:1` for normal text and `>= 3:1` for large text and UI components against the actual transformed background, adjusting lightness while preserving hue.

### Feature 5 — Layered Premium Dark Engine
- **FR-5.1:** Map original site surfaces onto semantic elevation layers: `Base`, `Surface`, `Elevated`, `Border`, `Text`, `Secondary`, `Muted`, `Accent/Link`, `Success`, `Warning`, `Danger`, and soft dark `Shadow`.
- **FR-5.2:** Preserve original visual hierarchy (e.g., white cards over light-gray canvas become `Surface` slightly lighter than `Base`; modals become `Elevated`).
- **FR-5.3:** Preserve original site identity (brand blues stay blue, success greens stay green, danger reds stay red) with saturation capped to prevent neon glare. Keep layout, spacing, border radii, and typography untouched.
- **FR-5.4:** Support CSS formats: `rgb/rgba`, `hsl/hsla`, hex, named colors, CSS custom properties (`var()`), `oklch`/`lab`/`lch`, `color-mix()`, linear/radial/conic gradients (transform each stop), `box-shadow`, `text-shadow`, borders, outlines, SVG `fill`/`stroke`, and `currentColor`.
- **FR-5.5:** Handle semi-transparent overlays, scrims, and frosted headers composited correctly over dark layers.
- **FR-5.6:** Prefer overriding site CSS variables when present, paired with scoped generated override rules using a deliberate specificity strategy (minimizing `!important`).
- **FR-5.7:** Use a generic engine first, complemented by a small site-adapter registry only for notorious hard cases.

### Feature 6 — Premium Themes (4 Built-In)
- **FR-6.1:** Ship **Midnight** (default), **Graphite**, **Warm Dark**, and **AMOLED Black** with exact palettes defined in `Design.md`.
- **FR-6.2:** Switching themes updates all open tabs live without page reload.
- **FR-6.3:** Popup and Options UI dynamically adopt the active theme's semantic layers.
- **FR-6.4:** Theme registry must be declarative so adding a new theme requires only one palette definition object.

### Feature 7 — Eye Comfort Controls
- **FR-7.1:** Live sliders for **Brightness**, **Contrast**, and **Warmth** (blue-light shift), plus **Dim media**, with numeric value readouts and a reset-to-default control.
- **FR-7.2:** Apply Brightness, Contrast, and Warmth exclusively via theme variables and the color engine — never via a whole-page CSS `filter`.
- **FR-7.3:** Support global defaults plus optional per-site overrides.

### Feature 8 — Per-Site Memory & Data Management
- **FR-8.1:** Persist per-origin settings: user mode override (`Auto` / `Always Dark` / `Never Dark`), detected state (`light` / `dark` / `mixed`), optional theme override, optional eye-comfort overrides.
- **FR-8.2:** Honor disabled sites indefinitely — never re-enable automatically against user choice.
- **FR-8.3:** Options page includes a searchable per-site rules manager (edit, delete, clear all).
- **FR-8.4:** Use `chrome.storage.sync` for settings and rules within quota limits, with `chrome.storage.local` as fast read cache and overflow/fallback (graceful quota handling).
- **FR-8.5:** Support JSON export/import of settings & rules and a confirmed Reset All Settings action.

### Feature 9 — One-Click Toggle, Shortcut, Icon & Context Menu
- **FR-9.1:** Prominent one-click toggle for the active site inside the popup.
- **FR-9.2:** Keyboard shortcut `Alt+Shift+D` (rebindable via `chrome.commands`) toggles the current site instantly without reload and restores the exact original page.
- **FR-9.3:** Dynamic toolbar icon/badge reflecting active, inactive/already-dark, or disabled status.
- **FR-9.4:** Minimal context menu item: `"Toggle SP Noctra on this site"`.

### Feature 10 — Global Modes & Auto Schedule
- **FR-10.1:** Support 5 global modes:
  1. `Auto` *(default)* — detect per site; convert light/mixed, leave dark alone.
  2. `Always Dark` — apply premium dark even to already-dark sites.
  3. `System` — follow OS/browser `prefers-color-scheme`.
  4. `Schedule` — active during user-defined `start–end` window (properly handling windows crossing midnight, e.g., `19:00–07:00`). *Skip geolocation-based sunrise/sunset to avoid location permission and network requests.*
  5. `Off` — inactive everywhere.
- **FR-10.2:** Mode changes and schedule boundaries update all open tabs live without reload.
- **FR-10.3:** Per-site rules always take precedence over the global mode.

### Dynamic Content Requirements
- **FR-11.1:** Batched, throttled, frame-budgeted `MutationObserver` theming infinite scroll, lazy sections, SPA transitions, modals, toasts, menus, and live dashboards as they appear.
- **FR-11.2:** Theme open Shadow DOM roots where permitted; document closed shadow root limitations honestly.
- **FR-11.3:** Theme same-origin iframes and cross-origin iframes where injection is allowed. Leave payment/CAPTCHA frames untouched if theming risks breaking them.
- **FR-11.4:** Support `adoptedStyleSheets` / constructable stylesheets where feasible.
- **FR-11.5:** Ignore extension-owned nodes/styles to prevent loops, and disconnect cleanly when disabled.

### UI Surfaces (Popup & Options Page)
- **Popup (~360px wide):** Brand header + tagline, hostname + live detected state chip & one-line explanation, large per-site toggle, 5-mode segmented control, 4-theme swatch picker, Brightness/Contrast/Warmth sliders + Reset, Dim Media slider, footer links (All Settings, shortcut hint).
- **Options Page (full tab):** Global mode & schedule pickers, default theme & eye-comfort defaults, searchable per-site rules manager, JSON export/import & Reset All, About section (version, local-only privacy summary, shortcut instructions, honest limitations).

---

## 5. Non-Functional Requirements

| Category | Requirement |
| :--- | :--- |
| **Performance** | Tiny `document_start` payload; dark background before first paint; chunked page transformation (no scroll-blocking long tasks); effectively zero idle CPU on already-dark sites; zero observer/listener leaks across SPA navigations. |
| **Privacy & Security** | 100% local offline execution. Zero tracking, analytics, ads, remote code, or network requests. No `eval`. Strict MV3 CSP. Sanitize any page-derived strings before CSS/DOM insertion. Minimal justified permissions only. |
| **Accessibility** | Full keyboard navigation, visible focus rings, proper ARIA labels/roles, `prefers-reduced-motion` support, `forced-colors` respect, WCAG AA contrast (`>= 4.5:1` normal, `>= 3:1` large/UI). |
| **Print Support** | Restore original light appearance inside `@media print` so printed pages do not waste ink. |
| **Internationalization** | Externalize all UI strings via `chrome.i18n` (`_locales/en/messages.json`), structured for future locales. |
| **Compatibility** | Chrome, Edge, and Brave (MV3). Gracefully handle restricted browser pages (`chrome://`, Chrome Web Store, PDF viewer internals, cross-origin/closed-shadow restrictions) without faking success. |

---

## 6. Out of Scope / Explicit Exclusions (v1.0.0)
- Geolocation or network-based sunrise/sunset scheduling (would require location permission or network access).
- Cloud accounts, telemetry, crash reporting, ads, or paywalls.
- Firefox / Safari ports (architecture remains clean, but MV3 Chromium build is v1.0.0 scope).
- Hundreds of brittle hardcoded per-site CSS overrides (generic engine first; small adapter registry only for edge cases).
- Modifying site layout, spacing, fonts, or border radii.

---

## 7. Deliverables & Definition of Done

### Required Deliverables
1. Complete production source code with strict TypeScript and clean modular architecture.
2. Working build producing unpacked `dist/` and packaged store-ready `.zip`.
3. `README.md` (overview, features, zero-flash & detection explanation, architecture, permissions justification, performance measurements, honest limitations, dev/build/test & Chrome load instructions).
4. `PRIVACY.md` (plain-language local-only privacy policy draft).
5. `QA_CHECKLIST.md` (manual QA grouped by Features 1–10 + dynamic content + real site archetypes).
6. Store listing draft using exact Section 1 brand identity & honest feature bullets.
7. Screenshot capture plan (plan only — no fabricated screenshots).
8. Vector SVG source icons + exported PNGs (`16`, `32`, `48`, `128`) plus state variants.

### Definition of Done (All 14 Must Pass)
1. Light site opens directly in premium dark with zero white flash.
2. Already-dark site is completely untouched in `Auto` mode.
3. Mixed site converts only its light sections.
4. Images, videos, logos, and charts keep true colors; monochrome dark logos stay visible.
5. All text, links, buttons, forms, tables, modals, and dropdowns pass contrast and remain usable.
6. Layered premium dark look with depth (no pure-black-everywhere, no inverted look).
7. All 4 themes work and switch live across open tabs.
8. Brightness, contrast, warmth, and media dimming update live.
9. Per-site on/off memory persists forever; rules manager, export/import, and reset work.
10. One-click toggle and `Alt+Shift+D` restore the exact original page instantly.
11. `Auto` / `Always Dark` / `System` / `Schedule` / `Off` modes work, including midnight-spanning schedules.
12. Dynamic content, SPA navigation, open Shadow DOM, and iframes never stay half-white or broken.
13. Zero tracking, zero network calls, minimal permissions, `PRIVACY.md` included.
14. `build`, `typecheck`, `lint`, unit tests, and Playwright E2E fixture tests all pass with complete documentation.
