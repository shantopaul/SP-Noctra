# SP Noctra — Premium Dark Mode for Every Website — Full Build Prompt for Gemini

You are a senior browser-extension engineer and product designer. Build a complete, production-ready, professional Chrome extension (Manifest V3, also compatible with Edge and Brave) according to the full specification below.

Do not give me a mockup, a demo, a partial prototype, placeholder code, TODO code, or a summary instead of the product. Build the real, working extension with complete code for every feature in this specification. Do not ask me questions. Where a detail is not specified, make the most professional decision yourself, document that decision in the README, and continue.

Version: 1.0.0.

## 0. Brand Identity — Name, Brand Title, Theme, and Description (Final, Use Exactly)

The product name is final. Use it exactly as written here everywhere: manifest name, popup header, options page, README, privacy policy, store listing, icons, and all UI text. Do not invent a different name, do not rename it, and do not use a placeholder name.

- **Product name:** SP Noctra
- **Pronunciation:** "SP NOK-tra" (Noctra comes from "night" — it signals premium darkness without sounding like a generic utility).
- **Brand title (full title, use for the Chrome Web Store listing title and anywhere a full title is needed):** SP Noctra — Premium Dark Mode for Every Website
- **Short brand title (use in the popup header and compact UI):** SP Noctra
- **Tagline (primary, use on the store listing, README header, and options page):** Every website, beautifully dark.
- **Tagline (secondary, use in marketing copy where a longer line fits):** Premium dark mode for the websites that forgot to build one.
- **Naming rules:** Always write "SP Noctra" with a space and capital N. Never write "SPNoctra", "Sp Noctra", or "Noctra SP". In very compact UI where space is limited, "Noctra" alone is acceptable. Keep the name in one central config/manifest place so it stays consistent everywhere.

### Short description (Chrome Web Store short description, use exactly)

Automatically turns light-only websites into a premium dark mode. Zero white flash, smart detection, images untouched.

### Full description (Chrome Web Store full description and README introduction, use as the base copy)

Some websites still only have a light mode. No dark option, no toggle, nothing — just a bright white page at midnight. SP Noctra fixes that automatically.

Open any light-only website and SP Noctra instantly converts it into a premium dark mode — before you even notice. No white flash. No flicker. No cheap color inversion. The page looks like its own designers built a beautiful dark theme for it: layered dark surfaces with real depth, soft borders, perfectly readable text, and the site's own brand colors preserved.

And if a website already has a proper dark mode? SP Noctra detects it and leaves it completely untouched. It only works where it's needed.

What makes SP Noctra different:

- **Zero white flash** — pages open directly in dark, from the very first frame.
- **Smart detection** — light sites get converted, already-dark sites are left alone, and mixed pages (dark header, light body) convert only their light sections.
- **Images stay true** — photos, videos, logos, and charts keep their real colors. Nothing is inverted.
- **Layered premium dark** — not flat pure black. Backgrounds, cards, and popups get separate soft dark shades, so the design keeps its depth.
- **4 premium themes** — Midnight, Graphite, Warm Dark, and AMOLED Black.
- **Eye comfort controls** — brightness, contrast, and warmth sliders, plus optional media dimming.
- **Per-site memory** — turn it off on any site and SP Noctra remembers, forever.
- **One-click toggle** — toolbar button or Alt+Shift+D restores the original page instantly.
- **Auto, System, and Schedule modes** — follow your system theme or set your own night hours.
- **Private by design** — everything runs locally in your browser. No tracking, no analytics, no data leaves your device.

SP Noctra is for people who live in dark mode and are tired of the few bright websites that break the spell. Every website, beautifully dark.

Note on copy honesty: the description above describes the product as specified in this document. When you finalize store copy after building, adjust any sentence that does not match the actually implemented behavior. Never add invented user counts, ratings, reviews, or claims like "millions of users" or "the best in the world".

### Brand theme and visual identity

- **Default theme:** Midnight (see Feature 6 for exact palettes). The whole brand is built around it: deep blue-black base `#0B0F14`, layered surfaces `#111820` / `#17212B`, soft border `#263241`, primary text `#E6EDF3`, accent `#6EA8FE`.
- **Brand character:** minimal, professional, technical, premium. Calm and confident, never playful-cartoonish, never neon-gamer style.
- **Typography:** system font stack in the extension UI (fast, native, premium). Headings semibold, generous spacing, no decorative fonts.
- **Icon direction:** an original, minimal mark suggesting night/eclipse/layered darkness — for example a dark layered circle or crescent formed by overlapping soft layers, in Midnight base with the `#6EA8FE` accent. It must read clearly at 16px. No generic moon clipart, no gradients-for-decoration, no glassmorphism.
- **UI surfaces:** popup and options page use the active theme's layered surfaces exactly like the transformed pages do, so the product itself demonstrates the premium look it creates.
- **Voice in UI copy:** short, clear, honest sentences. Status text always reflects real engine state (for example "Detected: Light — premium dark applied" or "Already dark — left untouched"). No hype words inside the product UI.

## 1. Product Idea and Core Promise

Many websites only have a light mode. They have no dark mode option at all. This extension fixes that automatically.

Core behavior:

- When the user opens a website, the extension detects whether the site is currently light or already dark.
- If the site is already dark, the extension does nothing to that site. It must not double-darken it, must not invert it, and must not change its colors.
- If the site is light, the extension automatically converts it into a premium dark mode before the user even notices. The result must look like the website was professionally designed in dark mode by its own designers.
- This must NOT look like a normal cheap dark mode. It must not be a simple color inversion. It must not be pure black everywhere. It must not break images, logos, charts, buttons, forms, or text readability.

The three words that define quality for this product: **instant, premium, unbreakable**.

- **Instant:** zero white flash, no visible delay, no flicker.
- **Premium:** layered dark surfaces, soft borders, correct contrast, preserved brand colors.
- **Unbreakable:** no half-white half-black pages, no invisible text, no inverted photos, no broken popups, dropdowns, modals, or forms.

## 2. Non-Negotiable Rules

1. Never use `filter: invert(1)` or `invert + hue-rotate` on the page or on large containers as the core method. That is the cheap approach this product exists to replace. It breaks images, fixed positioning, stacking, and performance.
2. Never apply a CSS filter to the html/body element that creates a new containing block and breaks `position: fixed` elements.
3. If a site is already dark, leave it completely untouched in Auto mode.
4. Every change the extension makes must be cleanly and completely reversible in one click, restoring the exact original page without a reload.
5. No tracking, no analytics, no ads, no remote code, no network requests of any kind. The extension works 100% locally and offline.
6. Minimal permissions. Justify every permission in the README and in a privacy policy draft.
7. Performance is a feature. The extension must never make a page feel slower, janky, or heavy on CPU/RAM.
8. No fake claims in the UI. If a status is shown (for example "Detected: Light"), it must come from the real detection engine.
9. Respect accessibility: `prefers-reduced-motion`, forced-colors mode, keyboard navigation, visible focus rings, and WCAG contrast minimums.
10. If any requirement is impossible due to a browser restriction (for example `chrome://` pages, the Chrome Web Store, PDF viewer internals, or cross-origin iframe internals), implement the closest correct behavior, never fake it, and document the limitation clearly in the README.

## 3. Feature 1 — Zero White Flash

This is the most important feature. The user must never see a white page flash before dark mode applies.

Requirements:

- The content script must run at `document_start`, before first paint, in all frames where allowed.
- Inject a small critical CSS payload immediately at `document_start` that paints the page background with the selected theme's base background color, so the very first frame the user sees is already dark.
- Keep a fast local cache (`chrome.storage.local`) of per-site decisions: for every visited origin, remember whether it was detected light, dark, or mixed, and what the user's per-site setting is. On repeat visits, apply the correct state from this cache instantly at `document_start`, before detection even runs.
- For a first visit to an unknown site in Auto mode, use this strategy: apply the provisional dark background immediately, run detection as early as possible, and if the site turns out to already be dark, remove the provisional layer before content becomes visible. The user must never see white, and must never see a dark site get double-darkened.
- The transition from provisional background to full themed page must be seamless: no flicker, no layout shift, no visible repaint jump.
- Also handle: page reload, back/forward navigation (bfcache restore), SPA route changes, tab restore on browser startup, and pages opened in background tabs.
- Test and document the actual behavior. In the README, explain exactly how zero-flash is achieved and any browser-imposed limits.

## 4. Feature 2 — Smart Light/Dark/Mixed Detection

Build a real detection engine, not a guess.

Signals to combine (weighted, with a confidence score):

- Computed background colors of `html`, `body`, and the largest visible layout regions (header, main, sidebar, footer, hero sections). Weight by visible area: a small dark header on a mostly white page means "mixed", not "dark".
- The site's own signals: `color-scheme` CSS property, `<meta name="color-scheme">`, `<meta name="theme-color">`, common dark-mode classes/attributes on html/body (for example class `dark`, `data-theme="dark"`, `data-bs-theme="dark"`), and whether the site is responding to `prefers-color-scheme`.
- Text color vs background color relationship in main content areas.
- Relative luminance calculation using the WCAG formula. Define clear thresholds for light, dark, and mixed, and document them in code comments and the README.

Behavior by result:

- **Light site:** apply the full premium dark transformation.
- **Dark site:** do nothing. Show status "Already dark — left untouched" in the popup.
- **Mixed site** (for example dark header + light body, or light cards on a dark background): convert only the light sections. Already-dark sections keep their original colors exactly. This per-section intelligence is a key premium differentiator; implement it properly by evaluating sections/regions individually, not just the whole page.
- **Low-confidence result:** apply the conservative transformation (backgrounds and text only, minimal color changes) rather than an aggressive one, and let the user override per site.

Re-detection triggers:

- The site's own theme toggle is clicked (class/attribute change on html/body).
- SPA navigation without page reload.
- Large DOM replacement.
- System theme change while in System mode.

Re-detection must be debounced and must never cause flicker loops (the extension's own changes must not trigger itself).

## 5. Feature 3 — Image, Video, and Logo Protection

- Photos, videos, canvas content, and picture elements must never be inverted or color-shifted. Their original colors stay exact.
- Provide an optional "Dim media" slider (0–30%, default 10%) that slightly reduces image/video brightness for night comfort, with instant restore on hover. Dimming must use a method that does not break layout, aspect ratio, or video controls.
- Background images: detect elements whose background is an image (not a flat color). Do not paint over them with a dark background color. If text sits on top of a background image, ensure readability with a subtle dark overlay/scrim only where needed.
- Logos and icons: many sites use a dark logo on a transparent background; on a dark theme it becomes invisible. Detect likely monochrome dark logos/icons (small images, SVG fills, icon fonts) and handle them intelligently: either place them on a subtle light chip/plate, or recolor only genuinely monochrome SVG/icon-font glyphs to the theme text color. Never recolor colorful brand logos. Brand colors must survive.
- SVG charts, diagrams, and maps: preserve data colors. Only adapt chart backgrounds, gridlines, and labels so they remain readable on dark. Never invert a map or chart into unreadable colors.
- QR codes and barcodes must remain scannable: keep them on a white plate.

## 6. Feature 4 — Readable Text and UI Guarantee

After transformation, everything must remain perfectly usable:

- Body text, headings, muted/secondary text, captions, and footnotes: correct contrast hierarchy (primary text strongest, secondary softer but still readable).
- Links: clearly distinguishable from body text in default, hover, visited, and active states. Preserve the site's link hue where possible, adjusted for dark-background contrast.
- Buttons: primary buttons keep their brand color identity (adjusted only enough for contrast); secondary/ghost buttons get proper dark surfaces and borders; disabled states remain visibly disabled; hover/active/focus states all work.
- Forms: text inputs, textareas, selects, dropdown menus, checkboxes, radio buttons, switches, sliders, date pickers, placeholders, autofill styling, validation error/success states, and focus rings — all fully themed and usable. Native dropdown popups that the browser renders must not clash jarringly.
- Tables: header rows, zebra striping, row hover, borders, and sticky headers all readable.
- Code blocks: dark code surface with preserved syntax highlighting colors, adjusted only where a token color is unreadable on dark.
- Modals, popups, tooltips, toasts, menus, drawers, cookie banners, chat widgets: themed consistently with elevated surface colors and soft shadows. Nothing may appear as a bright white box on a dark page.
- Scrollbars: slim, dark, premium styled (where the browser allows), for both page and inner scrollable areas.
- Text selection color: themed, readable.
- Focus indicators: always visible, never removed.
- Contrast standard: normal text at least 4.5:1, large text and UI components at least 3:1, measured against the actual transformed background. Build this check into the color engine, not as an afterthought. If a transformed foreground fails contrast, automatically adjust its lightness until it passes while preserving hue as much as possible.

## 7. Feature 5 — Layered Premium Dark (Not Pure Black)

The premium look comes from depth. Every theme must define semantic layers, and the transformation must map the site's surfaces onto these layers intelligently:

- Base background (page canvas)
- Surface (cards, panels, sections)
- Elevated surface (modals, dropdowns, popups, sticky headers)
- Border (soft, low-contrast separators — never harsh white lines)
- Primary text / secondary text / muted text
- Accent / link color
- Success / warning / danger colors (adjusted for dark, meanings preserved)
- Shadow style (soft, deep, subtle — dark-mode appropriate, not light-mode shadows copied over)

Mapping rules:

- A white page background becomes the base layer. White cards on a light gray page become the surface layer, slightly lighter than the base, so the card separation the designer intended is preserved. Popups/modals become the elevated layer. Depth relationships from the original design must survive the transformation.
- Preserve the site's color identity: a blue brand stays blue, a green success stays green, a red sale badge stays red. Adjust lightness/saturation for dark backgrounds; do not flatten everything to gray.
- Avoid excessive gradients and glassmorphism. The look is minimal, technical, professional, premium.
- Rounded corners, spacing, typography, and layout of the original site must not change. Only color, shadow, and border treatment change. The site must still look like itself, just professionally dark.

Color transformation engine requirements:

- Parse and handle: rgb/rgba, hsl/hsla, hex, named colors, CSS variables (`var()`), oklch/lab/lch where present, `color-mix()`, gradients (transform each stop), box-shadows, text-shadows, borders, outlines, SVG fill/stroke, and `currentColor`.
- Transform by remapping lightness into the dark range while preserving hue and capping saturation so colors do not become neon on dark.
- Handle transparency correctly: semi-transparent overlays, scrims, and frosted headers must composite correctly over dark surfaces.
- Prefer overriding the site's own CSS variables when a site uses them (cleanest result), combined with generated override rules for elements that do not use variables. Use a specificity strategy that wins against site styles without spraying `!important` everywhere; document the strategy.
- Architecture: a generic engine first, plus a small site-adapter registry for famous hard cases. Do not hardcode hundreds of sites. The generic engine must be good enough that adapters are the exception.

## 8. Feature 6 — Premium Themes

Ship these 4 themes with exactly these semantic palettes (you may fine-tune slightly for contrast, but keep the character of each):

### Theme A — Midnight (default)

- Base `#0B0F14`, Surface `#111820`, Elevated `#17212B`, Border `#263241`
- Text `#E6EDF3`, Secondary `#B7C3CF`, Muted `#9AA9B8`, Accent `#6EA8FE`

### Theme B — Graphite

- Base `#101012`, Surface `#17181B`, Elevated `#1F2126`, Border `#2E3138`
- Text `#ECEEF1`, Secondary `#C4C8CF`, Muted `#A6ABB5`, Accent `#8AB4FF`

### Theme C — Warm Dark

- Base `#14100D`, Surface `#1D1813`, Elevated `#282019`, Border `#3A2E24`
- Text `#F2E8DC`, Secondary `#D8C8B2`, Muted `#B8A894`, Accent `#E0A458`

### Theme D — AMOLED Black

- Base `#000000`, Surface `#0A0A0A`, Elevated `#121212`, Border `#262626`
- Text `#F5F5F5`, Secondary `#D4D4D4`, Muted `#A3A3A3`, Accent `#7DD3FC`

- Theme switching applies instantly to all open tabs without reload.
- The popup itself and the options page must be designed in the same premium dark style, using the active theme.
- Structure the theme system so adding a new theme later is adding one palette object, nothing more.

## 9. Feature 7 — Eye Comfort Controls

- Brightness slider, Contrast slider, Warmth slider (shifts the palette warmer/cooler, reducing blue light feel at night).
- Implement these through the theme variables and color engine, NOT through a whole-page CSS filter (filters break fixed elements and hurt performance).
- Sliders update the page live as the user drags, with sensible ranges and a reset-to-default button.
- Settings apply globally by default, with optional per-site override of the same controls.

## 10. Feature 8 — Per-Site Memory

- For every site (origin), remember: user choice (Auto / Always Dark / Never Dark), detected state (light/dark/mixed), chosen theme override if any, eye-comfort overrides if any.
- If the user turns the extension off on a site, it stays off on that site forever until the user changes it. Never fight the user.
- Popup shows the current site, its detected state, and its current setting clearly.
- Options page includes a searchable list of all per-site rules with the ability to edit or delete each rule, plus "clear all site rules".
- Settings sync: use `chrome.storage.sync` for user settings and site rules where size limits allow, with `chrome.storage.local` as the fast cache and fallback. Handle sync quota limits gracefully and document the approach.
- Export/import all settings and site rules as a JSON file. Reset-all-settings button with confirmation.

## 11. Feature 9 — One-Click Toggle and Keyboard Shortcut

- Toolbar popup: one big, obvious toggle for the current site, plus global mode control.
- Keyboard shortcut (default `Alt+Shift+D`, user-changeable via `chrome.commands`) toggles dark mode on the current site instantly, without reload, with clean removal/restoration.
- Toolbar icon must reflect state: active on this site, inactive/already-dark, or disabled for this site. Use badge or icon variants; keep it subtle and premium.
- Context menu item: "Toggle SP Noctra on this site" (and keep the menu minimal).

## 12. Feature 10 — Auto Schedule and System Sync

Modes (global setting):

1. **Auto (default):** detect per site; convert light sites, leave dark sites alone, always on.
2. **Always Dark:** convert every site; even already-dark ones get the premium theme treatment.
3. **System:** follow the operating system / browser `prefers-color-scheme`; when the system is dark, convert light sites; when the system is light, do nothing.
4. **Schedule:** user sets start and end times (for example 19:00–07:00); dark conversion is active only inside that window. Handle windows that cross midnight correctly. Optional sunrise/sunset mode may be added only if it needs no location permission and no network; otherwise skip it and document why.
5. **Off:** extension does nothing anywhere.

- Mode changes and schedule boundaries apply to all open tabs live, without reload.
- Per-site rules always win over the global mode.

## 13. Dynamic Content — Never Half-Broken

This is invisible to the user and absolutely mandatory:

- Use `MutationObserver` (batched, throttled, budgeted) so newly added content — infinite scroll items, lazy-loaded sections, SPA view changes, newly opened modals/menus/toasts, chat messages, live-updating dashboards — is themed as it appears, with no white flash of the new content.
- Handle Shadow DOM (open shadow roots): theme inside components where the platform allows. Document closed-shadow-root limits honestly.
- Handle iframes: same-origin iframes fully themed; cross-origin iframes themed via content script injection into the frame where permitted. Payment/CAPTCHA frames must not be broken; if theming a frame risks breaking it, leave that frame alone and document it.
- Handle content inside `adoptedStyleSheets` / constructable stylesheets where feasible.
- The observer must ignore the extension's own injected nodes/styles to prevent loops, must disconnect cleanly when disabled, and must have a strict per-frame work budget so heavy pages never jank.
- Re-apply correctly after the site itself re-renders, swaps stylesheets, or toggles its own theme.

## 14. Popup and Options UI Design

Design language: minimal, professional, technical, premium dark. No excessive gradients, no glassmorphism, no stock imagery, no fake statistics. System font stack. Smooth micro-transitions that respect `prefers-reduced-motion`.

### Popup (approx. 360px wide)

- Header: "SP Noctra" brand name with the tagline treatment from Section 0, current site hostname, detected state chip (Light / Already Dark / Mixed) with a one-line explanation.
- Main toggle for this site (large, satisfying, clearly labeled with the current state).
- Mode selector: Auto / Always / System / Schedule / Off (segmented control).
- Theme picker: 4 theme swatches showing base/surface/accent, selected state clear.
- Eye comfort: Brightness, Contrast, Warmth sliders with value labels and reset.
- Dim media slider.
- Footer links: All settings (options page), keyboard shortcut hint.
- Every control works instantly and persists. No dead buttons, no placeholder UI.

### Options page (full tab)

- Global mode and schedule time pickers.
- Default theme and eye-comfort defaults.
- Per-site rules manager (search, edit, delete, clear all).
- Export/import settings JSON, reset all.
- About section: version, privacy summary ("everything runs locally, no data leaves your browser"), keyboard shortcut instructions, known limitations.
- Fully keyboard navigable, proper labels, focus states, sufficient contrast.

Icons: create clean original vector icons (SVG source included) and export all required PNG sizes (16, 32, 48, 128) plus state variants. The icon must look premium at 16px, not like a generic moon clipart.

## 15. Technical Architecture

- Manifest V3. TypeScript in strict mode. No heavy framework in the content script; keep the injected code as small and fast as possible. Zero runtime dependencies preferred; any dependency must be justified in the README.
- Build tooling: Vite (or equally standard tooling) with a single `npm run build` producing a ready-to-load `dist/` folder and a packaged `.zip` for store submission. `npm run dev`, `npm test`, `npm run lint`, and `npm run typecheck` must all work.
- Suggested structure (improve if you have a better professional layout, but keep this separation of concerns):
  - `src/background/` — service worker: settings, site rules cache, icon state, commands, context menu, schedule alarms.
  - `src/content/` — document_start injector, detection engine, color engine, style generator, mutation observer, shadow/iframe handling.
  - `src/popup/` and `src/options/` — UI.
  - `src/shared/` — types, settings schema with versioning and migration, theme palettes, color utilities, messaging protocol (typed messages between popup/options/background/content).
  - `src/adapters/` — small site-adapter registry.
  - `tests/` — unit tests and fixture pages.
- Settings schema must be versioned with a migration path, so future updates never wipe user settings.
- All messaging between contexts must be typed and validated; content scripts must fail gracefully on pages where injection is not allowed.
- Permissions: request the minimum. Explain in the README why each permission (for example storage, scripting/activeTab or host permissions for all sites) is required for the core feature. No permission that is not used.
- Security: no `eval`, no remote code, strict CSP, sanitize anything derived from page content before using it in selectors or styles, never inject page-controlled strings as raw CSS/HTML.
- Print: when printing, the original light page prints (dark backgrounds waste ink). Respect print stylesheets and forced-colors mode.
- Internationalization: externalize all UI strings (`chrome.i18n`) with English complete; structure ready for more languages.

Performance budgets (measure and report in README):

- Critical `document_start` payload: as small as possible; first dark frame before first paint.
- Full transformation of a typical page: no visible delay; heavy work chunked so no single long task blocks scrolling.
- Idle cost on an already-dark site: effectively zero (detection once, then dormant).
- Memory: no leaks across SPA navigations; observers and listeners cleaned up on disable/navigation.

## 16. Testing and Acceptance Criteria

### Automated tests

- Unit tests (Vitest or equivalent) for: color parsing (all formats), luminance/contrast math, lightness remapping, theme palette contrast compliance, detection thresholds, settings migration, schedule window logic (including crossing midnight).
- End-to-end tests (Playwright or equivalent) with local fixture pages you create: pure light page, pure dark page, mixed page (dark header + light body), page with images/logos/charts/tables/forms/modals/dropdowns, SPA page with dynamic content, shadow DOM component page, iframe page, page with CSS variables, page with gradients and transparent overlays.
- Every fixture test must assert: correct detection result, no-white-flash strategy applied, text contrast passes, images untouched, toggle off restores the original page exactly.

### Manual QA checklist

Write it as a file, grouped by feature 1–10 plus dynamic content:

- Test on real site types: news article, documentation site, e-commerce product page, admin dashboard, email/webmail UI, code hosting UI, video site, maps, banking-style form pages, government/university sites with old-fashioned light design.
- For each: detection correct, zero white flash, premium look, images/logos intact, forms usable, popups themed, toggle restores original, per-site memory respected, performance smooth.

### Definition of done — all of these must be true

1. Light site opens directly in premium dark with zero white flash.
2. Already-dark site is completely untouched in Auto mode.
3. Mixed site converts only its light sections.
4. Images, videos, logos, and charts keep their true colors; dark logos remain visible.
5. All text, links, buttons, forms, tables, modals, and dropdowns pass contrast and remain fully usable.
6. Layered premium look with depth; no pure-black-everything, no inverted look.
7. All 4 themes work and switch live across tabs.
8. Brightness/contrast/warmth and media dimming work live.
9. Per-site on/off is remembered forever; rules manager, export/import, and reset all work.
10. One-click toggle and `Alt+Shift+D` restore the exact original page instantly.
11. Auto / Always / System / Schedule / Off modes all behave correctly, including schedule across midnight.
12. Dynamic content, SPA navigation, Shadow DOM, and iframes never appear half-white or broken.
13. No tracking, no network calls, minimal permissions, privacy policy draft included.
14. Build, typecheck, lint, and all tests pass. README complete.

## 17. Deliverables

Deliver the complete project, not fragments:

1. Full source code in the structure above, clean, commented where decisions are non-obvious, professional naming.
2. Working build producing `dist/` and a store-ready zip.
3. `README.md`: what it is, feature list, how detection and zero-flash work, architecture, permissions justification, performance notes, known limitations (honest list), development/build/test instructions, how to load unpacked in Chrome.
4. `PRIVACY.md`: plain-language privacy policy draft (local-only processing, no data collection).
5. Manual QA checklist file covering every acceptance criterion.
6. Chrome Web Store listing draft using the final brand identity from Section 0 exactly: title "SP Noctra — Premium Dark Mode for Every Website", the short description and full description provided there (adjusted only where implemented behavior differs), feature bullets — honest copy, no exaggerated or fake claims, no invented user counts or ratings.
7. Screenshot plan: exactly which screenshots to capture (before/after on light sites, popup, themes, options) — the plan only, do not fake screenshots.
8. Icons: SVG source plus all PNG sizes and state variants.

## 18. Working Method

- Build in logical phases: (1) project scaffold + manifest + build, (2) shared types/settings/themes/color utilities + unit tests, (3) detection engine, (4) zero-flash injector + transformation engine, (5) dynamic content/shadow/iframe handling, (6) popup UI, (7) options page + site rules, (8) modes/schedule/shortcut/icon state, (9) adapters + polish, (10) tests, QA checklist, docs, packaging.
- Make many small git commits, one per module/feature, with clear commit messages. Do not dump everything in one giant commit.
- After each phase, run typecheck, lint, and tests, and fix failures before moving on. Never leave the project in a broken state.
- At the end, give me a final report: what was built, how each of the 10 features plus dynamic content is implemented, test results, performance notes, known limitations, and exact steps for me to load and test the extension in Chrome.

Quality bar: this must feel like a premium product a professional team shipped, not a tutorial project. Every detail — contrast, depth, borders, shadows, focus rings, scrollbar, selection color, popup design, icon, empty states, error states — must be deliberate. If you are choosing between a quick hack and the correct professional implementation, always choose the correct one.
