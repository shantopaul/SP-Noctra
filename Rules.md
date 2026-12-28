# Rules — SP Noctra

**Product:** SP Noctra — Premium Dark Mode for Every Website  
**Purpose:** Non-negotiable engineering standards, library policies, error-handling rules, and strict boundaries for AI and human contributors.  

---

## 1. Brand & Copy Rules

- **Exact Name:** Always write `SP Noctra` (with a space and capital `N`). Never write `SPNoctra`, `Sp Noctra`, or `Noctra SP`. Only use `Noctra` alone where ultra-compact UI physically cannot fit `SP Noctra`.
- **Single Source of Truth:** Keep the brand name, tagline, version, and copy constants in `src/shared/brand.ts`, `manifest.json`, and `_locales/en/messages.json`. Do not scatter hardcoded brand strings.
- **Honest UI Copy:** Every status badge and explanation must reflect actual engine state (e.g., `"Detected: Light — premium dark applied"`, `"Already dark — left untouched"`). Never fake detection states or claim success on restricted pages.
- **No Fake Marketing Claims:** Never invent user counts, ratings, reviews, or claims like `"millions of users"` or `"#1 extension"`.

---

## 2. What to Use vs. What to Avoid

### Core Dark-Mode Technique
| ✅ Use | ❌ Avoid |
| :--- | :--- |
| Layered semantic color transformation (`base` / `surface` / `elevated` / `border`) | `filter: invert(1)` or `invert() hue-rotate()` on `html`, `body`, or large containers |
| CSS custom property overrides first + scoped generated rules | Spraying `!important` on every rule unconditionally |
| Theme variable / color-engine adjustments for Brightness, Contrast, Warmth | Whole-page CSS `filter` (creates containing blocks, breaks `position: fixed`, hurts FPS) |
| Direct protection of `<img>`, `<video>`, `<picture>`, `<canvas>`, colorful logos, QR codes | Inverting, tinting, or washing out photos, videos, charts, maps, or QR codes |
| Per-section classification for Mixed pages | All-or-nothing whole-page dark conversion on mixed pages |
| Reversible stylesheet/attribute/WeakMap teardown restoring exact original DOM | Destructive DOM rewriting or forcing a page reload to turn dark mode off |
| Generic engine first + tiny curated adapter registry | Hardcoding hundreds of brittle site-specific stylesheets |

### Libraries & Dependencies
| ✅ Use | ❌ Avoid |
| :--- | :--- |
| **Zero runtime dependencies** in extension bundle (`src/`) | React, Vue, Svelte, jQuery, Lodash, Tailwind runtime, or heavy color libs in content scripts |
| Native Web APIs (`MutationObserver`, `matchMedia`, `CSS.escape`, `adoptedStyleSheets`, `WeakMap`, `requestAnimationFrame`) | Polyfills or bloated compatibility bundles for modern Chromium APIs |
| Dev-only standard tooling: `typescript`, `vite`, `vitest`, `@playwright/test`, `eslint`, `prettier` | Unmaintained plugins, obscure bundlers, or unnecessary dev dependencies |
| Native `chrome.i18n` (`_locales/en/messages.json`) | Runtime i18n frameworks |
| Justification in `README.md` for **every** dependency added | Adding a dependency when 30 lines of clean TypeScript suffice |

### Permissions, Privacy & Security
| ✅ Use | ❌ Avoid |
| :--- | :--- |
| Minimal MV3 permissions: `storage`, `alarms`, `contextMenus`, `activeTab`, `<all_urls>` | `geolocation`, `history`, `cookies`, `bookmarks`, `webRequest`, `clipboardRead`, or unused permissions |
| 100% local, offline execution | Any network request (`fetch`, `XMLHttpRequest`, `WebSocket`, beacons), telemetry, analytics, ads, or CDN fonts/assets |
| Strict MV3 CSP (`script-src 'self'; object-src 'self';`) | `eval()`, `new Function()`, remote code, inline `<script>` tags |
| `createElement` + `textContent` + `CSS.escape()` + allowlist sanitization | `innerHTML` with dynamic/page strings, raw interpolation of page class names/attributes/URLs into CSS |
| Plain-language privacy honesty in `PRIVACY.md` | Hidden data sharing or vague permission explanations |

### CSS, Performance & Accessibility
| ✅ Use | ❌ Avoid |
| :--- | :--- |
| `@media not print` wrapping theme styles so printing stays light | Dark-ink-wasting print output |
| `@media (forced-colors: active)` opt-out so OS high-contrast works | Overriding user OS accessibility contrast modes |
| `prefers-reduced-motion: reduce` respected in popup/options transitions | Mandatory animations or flashy transitions |
| WCAG contrast solver built into the color engine (`>= 4.5:1` normal, `>= 3:1` large/UI) | Leaving muted text, links, placeholders, or disabled states unreadable |
| Always-visible focus rings and full keyboard navigation | `outline: none` without a clear replacement focus indicator |
| Bounded caches (`Map` with size cap) & `WeakMap` element tracking | Unbounded memory caches or retaining detached DOM nodes across SPA routes |
| Frame-budgeted `MutationObserver` ignoring SP Noctra's own nodes | Unthrottled `subtree: true` loops that freeze infinite-scroll pages or self-trigger |

---

## 3. Error-Handling Rules

1. **Fail Gracefully on Restricted Pages:** Never throw uncaught errors on `chrome://`, `chrome-extension://`, `edge://`, Chrome Web Store, `view-source:`, or PDF viewer internals. Detect restricted URLs up front via `src/shared/url.ts`.
2. **Defend Cross-Origin Boundaries:** Accessing `iframe.contentDocument`, `sheet.cssRules`, or `chrome.runtime` in invalidated extension contexts can throw `SecurityError` or `"Extension context invalidated"`. Wrap every boundary read in targeted `try/catch` blocks, clean up observers if the extension context is invalidated, and continue silently without crashing the host page.
3. **Never Crash on Weird CSS Colors:** `src/shared/color/parse.ts` must return `null` on unknown, malformed, or `var()`-unresolved values — never throw. Callers must preserve the original declaration when parsing returns `null`.
4. **Validate Every Message:** All runtime messages between Popup, Options, Background, and Content Script must pass explicit runtime type guards (`src/shared/messages.ts`) before executing. Ignore malformed messages safely.
5. **Quota-Safe Storage Writes:** Always catch storage quota errors when writing to `chrome.storage.sync`. Fall back seamlessly to `chrome.storage.local`, keep user data intact, and expose honest sync status in the Options page.
6. **No Silent Broken Features:** In the Popup/Options UI, handle rejected actions gracefully with a concise, honest error message (e.g., invalid JSON import file, restricted tab cannot be themed).
7. **Strict TypeScript Hygiene:** Never suppress type errors with `@ts-ignore` or careless `as any`. Use `unknown` + type guards for external data (JSON import, storage payloads, messages).

---

## 4. Payment, Auth & Sensitive Frame Boundaries

- Never aggressively inject theming overrides into known payment checkout, banking 3DS, or CAPTCHA iframes (e.g., Stripe, PayPal, Adyen, Braintree, reCAPTCHA, hCaptcha, Cloudflare Turnstile).
- If a frame cannot be safely inspected or clearly belongs to a sensitive widget, leave that frame untouched and document the limitation honestly in `README.md`.
- Never solve, modify, hide, or tamper with security challenges, cookie consent logic, or form submission behavior.

---

## 5. Git & Development Discipline

- Build phase by phase according to `Phases.md`.
- Make **small, focused git commits** — one logical module or feature per commit, with clear conventional commit messages (e.g., `feat(color): add WCAG luminance and contrast solver`). Never dump an entire phase or project into one giant commit.
- After every phase, run and pass:
  1. `npm run typecheck`
  2. `npm run lint`
  3. `npm test`
  4. `npm run build` *(and Playwright E2E once fixtures exist)*
- Never leave the repository in a broken state between phases.
- Update `Memory.md` after every completed file, module, or phase.

---

## 6. Explicit Boundaries for AI Assistants

1. **No Placeholders or Stubs:** Do not ship `TODO`, `FIXME`, empty handlers, mock data, or partial prototypes. Every visible button, slider, link, and mode must genuinely work.
2. **Respect Exact Spec:** Do not rename `SP Noctra`, alter the 4 theme palettes' character, or replace the semantic color engine with a CSS filter shortcut.
3. **Never Fabricate Verification:** Do not claim tests, builds, benchmarks, or Chrome checks passed unless they were actually executed in this session and passed. Report honest failures or unrun checks.
4. **Update Documentation When Decisions Change:** Whenever an implementation detail requires a pragmatic deviation or encounters a browser limitation, document the exact reason in `README.md` and `Memory.md`.
5. **Keep Changes Minimal & Modular:** Avoid monolithic files (> ~400 lines when cleanly splittable). Keep pure logic (`src/shared/`) strictly decoupled from DOM and `chrome.*` APIs so unit tests run directly in Node.
6. **Check `Rules.md` + `Memory.md` Before Coding:** Before starting any phase or editing files, verify current status in `Memory.md` and ensure the planned change complies with every rule above.
